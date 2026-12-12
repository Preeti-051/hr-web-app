import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { countWorkingDays } from "@/lib/leave-utils";
import { sendMail } from "@/lib/mailer";
import { AppError, handleApiError } from "@/lib/api-error";

const applyLeaveSchema = z.object({
  leaveType: z.enum(["CASUAL", "SICK", "EARNED", "UNPAID"]),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().min(4, "Please enter a brief reason"),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);

    const currentYear = new Date().getFullYear();

    let reqWhere: Record<string, unknown> = { employeeId: session.employeeId };
    if (isHR(session.role)) {
      reqWhere = {};
    } else if (isManagerOrHR(session.role)) {
      reqWhere = {
        OR: [
          { employeeId: session.employeeId },
          { employee: { managerId: session.employeeId } },
        ],
      };
    }

    const [balances, requests, holidays] = await Promise.all([
      prisma.leaveBalance.findMany({
        where: { employeeId: session.employeeId, year: currentYear },
      }),
      prisma.leaveRequest.findMany({
        where: reqWhere,
        include: {
          employee: {
            select: { id: true, firstName: true, lastName: true, employeeCode: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.holiday.findMany({ orderBy: { date: "asc" } }),
    ]);

    return NextResponse.json({ balances, requests, holidays });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);

    const body = await req.json();
    const data = applyLeaveSchema.parse(body);

    const start = new Date(`${data.startDate}T00:00:00.000Z`);
    const end = new Date(`${data.endDate}T00:00:00.000Z`);
    if (end < start) {
      throw new AppError("End date cannot be before start date", 400);
    }

    const holidays = await prisma.holiday.findMany();
    const holidaySet = new Set(holidays.map((h) => h.date.toISOString().slice(0, 10)));
    const totalDays = countWorkingDays(start, end, holidaySet);

    if (totalDays <= 0) {
      throw new AppError("Selected range contains zero working days", 400);
    }

    const year = start.getUTCFullYear();
    const balance = await prisma.leaveBalance.findUnique({
      where: {
        employeeId_leaveType_year: {
          employeeId: session.employeeId,
          leaveType: data.leaveType,
          year,
        },
      },
    });

    if (!balance || balance.allocated - balance.used < totalDays) {
      throw new AppError(
        `Insufficient ${data.leaveType.toLowerCase()} leave balance (requested ${totalDays} day(s))`,
        409
      );
    }

    // Check overlapping pending/approved requests
    const overlapping = await prisma.leaveRequest.findFirst({
      where: {
        employeeId: session.employeeId,
        status: { in: ["PENDING", "APPROVED"] },
        AND: [{ startDate: { lte: end } }, { endDate: { gte: start } }],
      },
    });
    if (overlapping) {
      throw new AppError("You already have an overlapping leave request for these dates", 409);
    }

    const created = await prisma.leaveRequest.create({
      data: {
        employeeId: session.employeeId,
        leaveType: data.leaveType,
        startDate: start,
        endDate: end,
        totalDays,
        reason: data.reason,
        status: "PENDING",
      },
    });

    // Notify manager (fire and forget)
    const emp = await prisma.employee.findUnique({
      where: { id: session.employeeId },
      include: { manager: { include: { user: true } } },
    });
    if (emp?.manager?.user?.email) {
      sendMail({
        to: emp.manager.user.email,
        subject: `Leave Request: ${emp.firstName} ${emp.lastName}`,
        text: `${emp.firstName} ${emp.lastName} requested ${totalDays} day(s) of ${data.leaveType} leave (${data.startDate} to ${data.endDate}).`,
        html: `<p><strong>${emp.firstName} ${emp.lastName}</strong> requested <strong>${totalDays} day(s)</strong> of ${data.leaveType} leave (${data.startDate} to ${data.endDate}).</p><p>Reason: ${data.reason}</p>`,
      }).catch((e) => console.error("[Mailer]", e));
    }

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
