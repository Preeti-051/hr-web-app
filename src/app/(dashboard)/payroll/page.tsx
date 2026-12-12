import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { PayrollClient } from "@/components/features/PayrollClient";

export default async function PayrollPage() {
  const session = await getSession();
  if (!session) return null;

  const hr = isHR(session.role);

  const [payslips, structures] = await Promise.all([
    prisma.payslip.findMany({
      where: hr ? {} : { employeeId: session.employeeId || "" },
      include: {
        employee: {
          select: { id: true, employeeCode: true, firstName: true, lastName: true },
        },
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    }),
    hr
      ? prisma.salaryStructure.findMany({
          include: {
            employee: {
              select: {
                id: true,
                employeeCode: true,
                firstName: true,
                lastName: true,
                jobTitle: true,
              },
            },
          },
          orderBy: { employee: { employeeCode: "asc" } },
        })
      : Promise.resolve([]),
  ]);

  return <PayrollClient payslips={payslips} structures={structures} isHR={hr} />;
}
