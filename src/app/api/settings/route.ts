import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

const actionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("DEPARTMENT"),
    name: z.string().min(2),
    code: z.string().min(2).max(10),
  }),
  z.object({
    type: z.literal("LEAVE_POLICY"),
    leaveType: z.enum(["CASUAL", "SICK", "EARNED", "UNPAID"]),
    annualQuota: z.number().int().min(0).max(365),
  }),
  z.object({
    type: z.literal("ANNOUNCEMENT"),
    title: z.string().min(3),
    body: z.string().min(5),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden", 403);

    const body = await req.json();
    const data = actionSchema.parse(body);

    if (data.type === "DEPARTMENT") {
      const dept = await prisma.department.create({
        data: { name: data.name.trim(), code: data.code.trim().toUpperCase() },
      });
      await recordAuditLog({
        actorId: session.userId,
        action: "DEPARTMENT_CREATED",
        entityType: "Department",
        entityId: dept.id,
        metadata: { name: dept.name, code: dept.code },
      });
      return NextResponse.json({ department: dept }, { status: 201 });
    }

    if (data.type === "LEAVE_POLICY") {
      const policy = await prisma.leavePolicy.upsert({
        where: { leaveType: data.leaveType },
        update: { annualQuota: data.annualQuota },
        create: { leaveType: data.leaveType, annualQuota: data.annualQuota },
      });
      await recordAuditLog({
        actorId: session.userId,
        action: "LEAVE_POLICY_UPDATED",
        entityType: "LeavePolicy",
        entityId: policy.id,
        metadata: { leaveType: data.leaveType, annualQuota: data.annualQuota },
      });
      return NextResponse.json({ policy });
    }

    const ann = await prisma.announcement.create({
      data: {
        title: data.title.trim(),
        body: data.body.trim(),
        authorId: session.userId,
      },
    });
    return NextResponse.json({ announcement: ann }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
