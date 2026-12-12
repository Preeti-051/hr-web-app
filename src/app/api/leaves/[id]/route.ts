import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { sendMail } from "@/lib/mailer";

const reviewLeaveSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewComment: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);
    if (!isManagerOrHR(session.role)) throw new AppError("Forbidden", 403);

    const { id } = await context.params;
    const leaveReq = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: { include: { user: true } } },
    });
    if (!leaveReq) throw new AppError("Leave request not found", 404);
    if (leaveReq.status !== "PENDING") {
      throw new AppError("Leave request already processed", 409);
    }

    if (!isHR(session.role) && leaveReq.employee.managerId !== session.employeeId) {
      throw new AppError("Forbidden: You can only review your direct reports", 403);
    }

    const body = await req.json();
    const { status, reviewComment } = reviewLeaveSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      if (status === "APPROVED") {
        const year = leaveReq.startDate.getUTCFullYear();
        const bal = await tx.leaveBalance.findUnique({
          where: {
            employeeId_leaveType_year: {
              employeeId: leaveReq.employeeId,
              leaveType: leaveReq.leaveType,
              year,
            },
          },
        });
        if (!bal || bal.allocated - bal.used < leaveReq.totalDays) {
          throw new AppError("Insufficient leave balance at approval time", 409);
        }

        await tx.leaveBalance.update({
          where: { id: bal.id },
          data: { used: { increment: leaveReq.totalDays } },
        });
      }

      return tx.leaveRequest.update({
        where: { id },
        data: {
          status,
          reviewerId: session.employeeId,
          reviewComment: reviewComment || null,
        },
      });
    });

    await recordAuditLog({
      actorId: session.userId,
      action: `LEAVE_${status}`,
      entityType: "LeaveRequest",
      entityId: id,
      metadata: {
        employeeId: leaveReq.employeeId,
        leaveType: leaveReq.leaveType,
        totalDays: leaveReq.totalDays,
      },
    });

    if (leaveReq.employee.user?.email) {
      sendMail({
        to: leaveReq.employee.user.email,
        subject: `Leave Request ${status}`,
        text: `Your ${leaveReq.leaveType} leave request (${leaveReq.totalDays} days) has been ${status.toLowerCase()}.`,
        html: `<p>Your <strong>${leaveReq.leaveType}</strong> leave request (${leaveReq.totalDays} days) has been <strong>${status}</strong>.</p>`,
      }).catch((e) => console.error("[Mailer]", e));
    }

    return NextResponse.json({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
