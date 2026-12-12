import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { AttendanceClient } from "@/components/features/AttendanceClient";

export default async function AttendancePage() {
  const session = await getSession();
  if (!session) return null;

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // Build 7-day week starting from Monday
  const dayOfWeek = todayUTC.getUTCDay();
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(todayUTC);
  monday.setUTCDate(monday.getUTCDate() + diffToMon);

  const weekDates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setUTCDate(d.getUTCDate() + i);
    weekDates.push(d.toISOString().slice(0, 10));
  }
  const sunday = new Date(`${weekDates[6]}T00:00:00.000Z`);

  let regWhere: Record<string, unknown> = { employeeId: session.employeeId || "" };
  let empWhere: Record<string, unknown> = { status: { not: "TERMINATED" } };

  if (isHR(session.role)) {
    regWhere = {};
  } else if (session.role === "DEPT_MANAGER") {
    regWhere = {
      OR: [
        { employeeId: session.employeeId || "" },
        { employee: { managerId: session.employeeId || "" } },
      ],
    };
    empWhere = {
      status: { not: "TERMINATED" },
      OR: [
        { id: session.employeeId || "" },
        { managerId: session.employeeId || "" },
      ],
    };
  } else {
    empWhere = { id: session.employeeId || "" };
  }

  const [todayLog, logs, regularizations, rosterEmployees, shifts] = await Promise.all([
    session.employeeId
      ? prisma.attendanceLog.findUnique({
          where: { employeeId_date: { employeeId: session.employeeId, date: todayUTC } },
        })
      : Promise.resolve(null),
    session.employeeId
      ? prisma.attendanceLog.findMany({
          where: { employeeId: session.employeeId },
          orderBy: { date: "desc" },
          take: 14,
        })
      : Promise.resolve([]),
    prisma.attendanceRegularization.findMany({
      where: regWhere,
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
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
      where: { date: { gte: monday, lte: sunday } },
    }),
  ]);

  return (
    <AttendanceClient
      initialTodayLog={
        todayLog
          ? {
              ...todayLog,
              date: todayLog.date.toISOString(),
              clockIn: todayLog.clockIn?.toISOString() ?? null,
              clockOut: todayLog.clockOut?.toISOString() ?? null,
            }
          : null
      }
      initialLogs={logs.map((l) => ({
        ...l,
        date: l.date.toISOString(),
        clockIn: l.clockIn?.toISOString() ?? null,
        clockOut: l.clockOut?.toISOString() ?? null,
      }))}
      initialRegularizations={regularizations.map((r) => ({
        ...r,
        attendanceDate: r.attendanceDate.toISOString(),
        requestedClockIn: r.requestedClockIn.toISOString(),
        requestedClockOut: r.requestedClockOut.toISOString(),
      }))}
      initialRosterEmployees={rosterEmployees}
      initialShifts={shifts.map((s) => ({
        ...s,
        date: s.date.toISOString(),
      }))}
      weekDates={weekDates}
      currentRole={session.role}
      currentEmployeeId={session.employeeId}
    />
  );
}
