import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { calculatePayslip } from "@/lib/payroll-utils";
import { countWorkingDays } from "@/lib/leave-utils";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

const runSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden", 403);

    const body = await req.json();
    const { month, year } = runSchema.parse(body);

    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));

    const [holidays, structures, unpaidLeaves] = await Promise.all([
      prisma.holiday.findMany({
        where: { date: { gte: monthStart, lte: monthEnd } },
      }),
      prisma.salaryStructure.findMany({
        include: { employee: true },
      }),
      prisma.leaveRequest.findMany({
        where: {
          leaveType: "UNPAID",
          status: "APPROVED",
          startDate: { lte: monthEnd },
          endDate: { gte: monthStart },
        },
      }),
    ]);

    const holidaySet = new Set(holidays.map((h) => h.date.toISOString().slice(0, 10)));
    const workingDays = countWorkingDays(monthStart, monthEnd, holidaySet) || 22;

    const generated = [];
    for (const st of structures) {
      if (st.employee.status === "TERMINATED") continue;

      const empUnpaid = unpaidLeaves
        .filter((l) => l.employeeId === st.employeeId)
        .reduce((sum, l) => sum + l.totalDays, 0);

      const calc = calculatePayslip({
        baseSalary: st.baseSalary,
        hraAllowance: st.hraAllowance,
        transportAllowance: st.transportAllowance,
        taxDeduction: st.taxDeduction,
        pfDeduction: st.pfDeduction,
        workingDays,
        unpaidDays: empUnpaid,
      });

      const payslip = await prisma.payslip.upsert({
        where: {
          employeeId_month_year: { employeeId: st.employeeId, month, year },
        },
        update: {
          workingDays,
          unpaidDays: empUnpaid,
          baseSalary: st.baseSalary,
          hraAllowance: st.hraAllowance,
          transportAllowance: st.transportAllowance,
          grossPay: calc.grossPay,
          taxDeduction: st.taxDeduction,
          pfDeduction: st.pfDeduction,
          unpaidDeduction: calc.unpaidDeduction,
          totalDeductions: calc.totalDeductions,
          netPay: calc.netPay,
          status: "FINALIZED",
          generatedAt: new Date(),
        },
        create: {
          employeeId: st.employeeId,
          month,
          year,
          workingDays,
          unpaidDays: empUnpaid,
          baseSalary: st.baseSalary,
          hraAllowance: st.hraAllowance,
          transportAllowance: st.transportAllowance,
          grossPay: calc.grossPay,
          taxDeduction: st.taxDeduction,
          pfDeduction: st.pfDeduction,
          unpaidDeduction: calc.unpaidDeduction,
          totalDeductions: calc.totalDeductions,
          netPay: calc.netPay,
          status: "FINALIZED",
        },
      });
      generated.push(payslip);
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "PAYROLL_RUN",
      entityType: "Payroll",
      entityId: `${year}-${month}`,
      metadata: { count: generated.length },
    });

    return NextResponse.json({ count: generated.length }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
