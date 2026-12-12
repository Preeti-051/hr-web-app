import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { SettingsClient } from "@/components/features/SettingsClient";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;
  if (!isHR(session.role)) redirect("/");

  const [departments, policies, auditLogs] = await Promise.all([
    prisma.department.findMany({
      include: { _count: { select: { employees: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.leavePolicy.findMany({ orderBy: { leaveType: "asc" } }),
    prisma.auditLog.findMany({
      include: { actor: { select: { email: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <SettingsClient
      departments={departments}
      policies={policies}
      auditLogs={auditLogs.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
