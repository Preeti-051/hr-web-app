import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { DashboardClient } from "@/components/features/DashboardClient";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const year = now.getFullYear();

  const hr = isHR(session.role);
  const mgrOrHr = isManagerOrHR(session.role);

  const [
    todayLog,
    myBalances,
    recentLogs,
    upcomingHolidays,
    announcements,
    pendingLeavesRaw,
    pendingRegsRaw,
    teamSpotlight,
  ] = await Promise.all([
    session.employeeId
      ? prisma.attendanceLog.findUnique({
          where: { employeeId_date: { employeeId: session.employeeId, date: todayUTC } },
        })
      : Promise.resolve(null),
    session.employeeId
      ? prisma.leaveBalance.findMany({
          where: { employeeId: session.employeeId, year },
        })
      : Promise.resolve([]),
    session.employeeId
      ? prisma.attendanceLog.findMany({
          where: { employeeId: session.employeeId },
          orderBy: { date: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    prisma.holiday.findMany({
      where: { date: { gte: todayUTC } },
      orderBy: { date: "asc" },
      take: 4,
    }),
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    mgrOrHr
      ? prisma.leaveRequest.findMany({
          where: hr
            ? { status: "PENDING" }
            : { status: "PENDING", employee: { managerId: session.employeeId || "" } },
          include: { employee: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    mgrOrHr
      ? prisma.attendanceRegularization.findMany({
          where: hr
            ? { status: "PENDING" }
            : { status: "PENDING", employee: { managerId: session.employeeId || "" } },
          include: { employee: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    prisma.employee.findMany({
      where: { status: { not: "TERMINATED" } },
      include: { department: { select: { name: true } } },
      orderBy: { employeeCode: "asc" },
      take: 3,
    }),
  ]);

  let hrStats = undefined;
  if (hr) {
    const [totalHeadcount, activeCount, probationCount, onLeaveCount, todayPresent, pendingLeaveCount, pendingRegCount] =
      await Promise.all([
        prisma.employee.count({ where: { status: { not: "TERMINATED" } } }),
        prisma.employee.count({ where: { status: "ACTIVE" } }),
        prisma.employee.count({ where: { status: "PROBATION" } }),
        prisma.employee.count({ where: { status: "ON_LEAVE" } }),
        prisma.attendanceLog.count({ where: { date: todayUTC } }),
        prisma.leaveRequest.count({ where: { status: "PENDING" } }),
        prisma.attendanceRegularization.count({ where: { status: "PENDING" } }),
      ]);
    hrStats = {
      totalHeadcount,
      activeCount,
      probationCount,
      onLeaveCount,
      attendancePulsePct:
        totalHeadcount > 0 ? Math.round((todayPresent / totalHeadcount) * 100) : 0,
      pendingLeaveCount,
      pendingRegCount,
    };
  }

  return (
    <DashboardClient
      role={session.role}
      userName={session.name}
      todayClockIn={todayLog?.clockIn?.toISOString() ?? null}
      todayClockOut={todayLog?.clockOut?.toISOString() ?? null}
      hrStats={hrStats}
      pendingLeaves={pendingLeavesRaw.map((l) => ({
        id: l.id,
        leaveType: l.leaveType,
        totalDays: l.totalDays,
        startDate: l.startDate.toISOString(),
        employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      }))}
      pendingRegs={pendingRegsRaw.map((r) => ({
        id: r.id,
        attendanceDate: r.attendanceDate.toISOString(),
        reason: r.reason,
        employeeName: `${r.employee.firstName} ${r.employee.lastName}`,
      }))}
      myBalances={myBalances.map((b) => ({
        leaveType: b.leaveType,
        allocated: b.allocated,
        used: b.used,
      }))}
      recentLogs={recentLogs.map((l) => ({
        id: l.id,
        date: l.date.toISOString(),
        clockIn: l.clockIn?.toISOString() ?? null,
        clockOut: l.clockOut?.toISOString() ?? null,
        status: l.status,
      }))}
      upcomingHolidays={upcomingHolidays.map((h) => ({
        id: h.id,
        name: h.name,
        date: h.date.toISOString(),
      }))}
      announcements={announcements.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        createdAt: a.createdAt.toISOString(),
      }))}
      teamSpotlight={teamSpotlight.map((e) => ({
        id: e.id,
        name: `${e.firstName} ${e.lastName}`,
        code: e.employeeCode,
        jobTitle: e.jobTitle,
        department: e.department.name,
        status: e.status,
      }))}
    />
  );
}
