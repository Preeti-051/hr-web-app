import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";

function getTodayUTC(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);

    const today = getTodayUTC();
    const [todayLog, logs] = await Promise.all([
      prisma.attendanceLog.findUnique({
        where: { employeeId_date: { employeeId: session.employeeId, date: today } },
      }),
      prisma.attendanceLog.findMany({
        where: { employeeId: session.employeeId },
        orderBy: { date: "desc" },
        take: 14,
      }),
    ]);

    return NextResponse.json({ todayLog, logs });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.employeeId) throw new AppError("Unauthorized", 401);

    const body = await req.json().catch(() => ({}));
    const location = typeof body.location === "string" ? body.location.slice(0, 120) : null;
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const today = getTodayUTC();
    const now = new Date();

    const existing = await prisma.attendanceLog.findUnique({
      where: { employeeId_date: { employeeId: session.employeeId, date: today } },
    });

    if (!existing) {
      const created = await prisma.attendanceLog.create({
        data: {
          employeeId: session.employeeId,
          date: today,
          clockIn: now,
          ipAddress,
          location,
          status: "PRESENT",
        },
      });
      return NextResponse.json({ action: "CLOCK_IN", log: created });
    }

    if (!existing.clockOut) {
      const updated = await prisma.attendanceLog.update({
        where: { id: existing.id },
        data: { clockOut: now },
      });
      return NextResponse.json({ action: "CLOCK_OUT", log: updated });
    }

    throw new AppError("Already clocked out for today. Submit a regularization if needed.", 409);
  } catch (err) {
    return handleApiError(err);
  }
}
