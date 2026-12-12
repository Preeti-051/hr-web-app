import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";

const createRegSchema = z.object({
  attendanceDate: z.string().min(1),
  requestedClockIn: z.string().min(1),
  requestedClockOut: z.string().min(1),
  reason: z.string().min(5, "Please provide a brief reason"),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);

    let where: Record<string, unknown> = { employeeId: session.employeeId };
    if (isHR(session.role)) {
      where = {};
    } else if (isManagerOrHR(session.role)) {
      where = {
        OR: [
          { employeeId: session.employeeId },
          { employee: { managerId: session.employeeId } },
        ],
      };
    }

    const regularizations = await prisma.attendanceRegularization.findMany({
      where,
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ regularizations });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);

    const body = await req.json();
    const data = createRegSchema.parse(body);

    const dateObj = new Date(`${data.attendanceDate}T00:00:00.000Z`);
    const clockInObj = new Date(`${data.attendanceDate}T${data.requestedClockIn}:00.000Z`);
    const clockOutObj = new Date(`${data.attendanceDate}T${data.requestedClockOut}:00.000Z`);

    if (clockOutObj <= clockInObj) {
      throw new AppError("Clock-out time must be after clock-in time", 400);
    }

    const reg = await prisma.attendanceRegularization.create({
      data: {
        employeeId: session.employeeId,
        attendanceDate: dateObj,
        requestedClockIn: clockInObj,
        requestedClockOut: clockOutObj,
        reason: data.reason,
        status: "PENDING",
      },
    });

    return NextResponse.json({ regularization: reg }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
