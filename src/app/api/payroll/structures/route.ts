import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

const salarySchema = z.object({
  employeeId: z.string().min(1),
  baseSalary: z.number().min(0),
  hraAllowance: z.number().min(0),
  transportAllowance: z.number().min(0),
  taxDeduction: z.number().min(0),
  pfDeduction: z.number().min(0),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden", 403);

    const structures = await prisma.salaryStructure.findMany({
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true, jobTitle: true },
        },
      },
      orderBy: { employee: { employeeCode: "asc" } },
    });

    return NextResponse.json({ structures });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden", 403);

    const body = await req.json();
    const data = salarySchema.parse(body);

    const structure = await prisma.salaryStructure.upsert({
      where: { employeeId: data.employeeId },
      update: {
        baseSalary: data.baseSalary,
        hraAllowance: data.hraAllowance,
        transportAllowance: data.transportAllowance,
        taxDeduction: data.taxDeduction,
        pfDeduction: data.pfDeduction,
      },
      create: data,
    });

    await recordAuditLog({
      actorId: session.userId,
      action: "SALARY_STRUCTURE_UPDATED",
      entityType: "SalaryStructure",
      entityId: structure.id,
      metadata: { employeeId: data.employeeId, baseSalary: data.baseSalary },
    });

    return NextResponse.json({ structure });
  } catch (err) {
    return handleApiError(err);
  }
}
