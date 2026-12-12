import { prisma } from "@/lib/prisma";
import { getSession, isHR, isManagerOrHR } from "@/lib/auth";
import { LeaveClient } from "@/components/features/LeaveClient";

export default async function LeavePage() {
  const session = await getSession();
  if (!session) return null;

  const year = new Date().getFullYear();
  let reqWhere: Record<string, unknown> = { employeeId: session.employeeId || "" };
  if (isHR(session.role)) {
    reqWhere = {};
  } else if (isManagerOrHR(session.role)) {
    reqWhere = {
      OR: [
        { employeeId: session.employeeId || "" },
        { employee: { managerId: session.employeeId || "" } },
      ],
    };
  }

  const [balances, requests, holidays] = await Promise.all([
    session.employeeId
      ? prisma.leaveBalance.findMany({
          where: { employeeId: session.employeeId, year },
        })
      : Promise.resolve([]),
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

  return (
    <LeaveClient
      initialBalances={balances}
      initialRequests={requests.map((r) => ({
        ...r,
        startDate: r.startDate.toISOString(),
        endDate: r.endDate.toISOString(),
      }))}
      initialHolidays={holidays.map((h) => ({
        ...h,
        date: h.date.toISOString(),
      }))}
      currentRole={session.role}
      currentEmployeeId={session.employeeId}
    />
  );
}
