import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

const reviewSchema = z.object({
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
    const reg = await prisma.attendanceRegularization.findUnique({
      where: { id },
      include: { employee: true },
    });
    if (!reg) throw new AppError("Regularization request not found", 404);
    if (reg.status !== "PENDING") {
      throw new AppError("Request has already been processed", 409);
    }

    if (!isHR(session.role) && reg.employee.managerId !== session.employeeId) {
      throw new AppError("Forbidden: You can only review your direct reports", 403);
    }

    const body = await req.json();
    const { status, reviewComment } = reviewSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      const updatedReg = await tx.attendanceRegularization.update({
        where: { id },
        data: {
          status,
          reviewerId: session.employeeId,
          reviewComment: reviewComment || null,
        },
      });

      if (status === "APPROVED") {
        await tx.attendanceLog.upsert({
          where: {
            employeeId_date: {
              employeeId: reg.employeeId,
              date: reg.attendanceDate,
            },
          },
          update: {
            clockIn: reg.requestedClockIn,
            clockOut: reg.requestedClockOut,
            status: "REGULARIZED",
          },
          create: {
            employeeId: reg.employeeId,
            date: reg.attendanceDate,
            clockIn: reg.requestedClockIn,
            clockOut: reg.requestedClockOut,
            status: "REGULARIZED",
          },
        });
      }

      return updatedReg;
    });

    await recordAuditLog({
      actorId: session.userId,
      action: `REGULARIZATION_${status}`,
      entityType: "AttendanceRegularization",
      entityId: id,
      metadata: { employeeId: reg.employeeId },
    });

    return NextResponse.json({ regularization: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
