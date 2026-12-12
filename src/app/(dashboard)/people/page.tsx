import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { decryptPII } from "@/lib/crypto";
import { PeopleClient } from "@/components/features/PeopleClient";

export default async function PeoplePage() {
  const session = await getSession();
  if (!session) return null;

  const [employees, departments] = await Promise.all([
    prisma.employee.findMany({
      include: {
        department: true,
        user: { select: { email: true, role: true, isActive: true } },
        manager: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
      },
      orderBy: { employeeCode: "asc" },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  const hr = isHR(session.role);
  const formatted = employees.map((emp) => {
    const showPII =
      hr || emp.id === session.employeeId || emp.managerId === session.employeeId;
    return {
      id: emp.id,
      userId: emp.userId,
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.user.email,
      role: emp.user.role,
      isActive: emp.user.isActive,
      jobTitle: emp.jobTitle,
      department: {
        id: emp.department.id,
        name: emp.department.name,
        code: emp.department.code,
      },
      manager: emp.manager,
      joiningDate: emp.joiningDate.toISOString(),
      status: emp.status,
      phone: showPII ? decryptPII(emp.phoneEncrypted) : null,
      emergencyName: showPII ? emp.emergencyName : null,
      emergencyPhone: showPII ? decryptPII(emp.emergencyPhoneEncrypted) : null,
      emergencyRelation: showPII ? emp.emergencyRelation : null,
    };
  });

  return (
    <PeopleClient
      initialEmployees={formatted}
      departments={departments.map((d) => ({ id: d.id, name: d.name, code: d.code }))}
      currentRole={session.role}
      currentEmployeeId={session.employeeId}
    />
  );
}
