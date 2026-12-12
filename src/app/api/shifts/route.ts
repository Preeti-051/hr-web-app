import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";

const assignShiftSchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().min(1),
  shiftName: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const startStr = searchParams.get("start") || new Date().toISOString().slice(0, 10);
    const startDate = new Date(`${startStr}T00:00:00.000Z`);
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 6);

    const empWhere: Record<string, unknown> = { status: { not: "TERMINATED" } };
    if (!isHR(session.role)) {
      if (session.role === "DEPT_MANAGER") {
        empWhere.OR = [
          { id: session.employeeId || "" },
          { managerId: session.employeeId || "" },
        ];
      } else {
        empWhere.id = session.employeeId || "";
      }
    }

    const [employees, shifts] = await Promise.all([
      prisma.employee.findMany({
        where: empWhere,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
          department: { select: { name: true } },
        },
        orderBy: { employeeCode: "asc" },
      }),
      prisma.shiftAssignment.findMany({
        where: {
          date: { gte: startDate, lte: endDate },
        },
      }),
    ]);

    return NextResponse.json({ employees, shifts, startDate: startStr });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isManagerOrHR(session.role)) throw new AppError("Forbidden", 403);

    const body = await req.json();
    const data = assignShiftSchema.parse(body);

    const target = await prisma.employee.findUnique({ where: { id: data.employeeId } });
    if (!target) throw new AppError("Employee not found", 404);
    if (!isHR(session.role) && target.managerId !== session.employeeId) {
      throw new AppError("Forbidden: You can only assign shifts to direct reports", 403);
    }

    const dateObj = new Date(`${data.date}T00:00:00.000Z`);
    const shift = await prisma.shiftAssignment.upsert({
      where: {
        employeeId_date: { employeeId: data.employeeId, date: dateObj },
      },
      update: {
        shiftName: data.shiftName,
        startTime: data.startTime,
        endTime: data.endTime,
      },
      create: {
        employeeId: data.employeeId,
        date: dateObj,
        shiftName: data.shiftName,
        startTime: data.startTime,
        endTime: data.endTime,
      },
    });

    return NextResponse.json({ shift }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
