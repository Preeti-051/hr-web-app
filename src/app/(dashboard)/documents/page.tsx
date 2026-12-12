import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { DocumentsClient } from "@/components/features/DocumentsClient";

export default async function DocumentsPage() {
  const session = await getSession();
  if (!session) return null;

  const hr = isHR(session.role);
  const [docs, employees] = await Promise.all([
    prisma.document.findMany({
      where: hr ? {} : { employeeId: session.employeeId || "" },
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    hr
      ? prisma.employee.findMany({
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
          orderBy: { employeeCode: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <DocumentsClient
      initialDocs={docs.map((d) => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
      }))}
      employees={employees}
      isHR={hr}
      currentEmployeeId={session.employeeId}
    />
  );
}
