import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { decryptPII, encryptPII } from "@/lib/crypto";
import { updateEmployeeSchema } from "@/lib/validators/employee";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    const { id } = await context.params;

    const emp = await prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        user: { select: { email: true, role: true, isActive: true } },
        manager: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
        documents: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!emp) throw new AppError("Employee not found", 404);

    const showPII =
      isHR(session.role) ||
      emp.id === session.employeeId ||
      emp.managerId === session.employeeId;

    return NextResponse.json({
      employee: {
        id: emp.id,
        userId: emp.userId,
        employeeCode: emp.employeeCode,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.user.email,
        role: emp.user.role,
        isActive: emp.user.isActive,
        jobTitle: emp.jobTitle,
        department: emp.department,
        manager: emp.manager,
        joiningDate: emp.joiningDate,
        status: emp.status,
        phone: showPII ? decryptPII(emp.phoneEncrypted) : null,
        emergencyName: showPII ? emp.emergencyName : null,
        emergencyPhone: showPII ? decryptPII(emp.emergencyPhoneEncrypted) : null,
        emergencyRelation: showPII ? emp.emergencyRelation : null,
        documents: showPII ? emp.documents : [],
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    const { id } = await context.params;

    const target = await prisma.employee.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!target) throw new AppError("Employee not found", 404);

    const hr = isHR(session.role);
    const isSelf = target.id === session.employeeId;
    if (!hr && !isSelf) {
      throw new AppError("Forbidden", 403);
    }

    const body = await req.json();
    const data = updateEmployeeSchema.parse(body);

    // Non-HR employees may only update their own personal contact info
    const updatePayload: Record<string, unknown> = {};
    if (data.phone !== undefined) updatePayload.phoneEncrypted = encryptPII(data.phone);
    if (data.emergencyName !== undefined) updatePayload.emergencyName = data.emergencyName;
    if (data.emergencyPhone !== undefined)
      updatePayload.emergencyPhoneEncrypted = encryptPII(data.emergencyPhone);
    if (data.emergencyRelation !== undefined)
      updatePayload.emergencyRelation = data.emergencyRelation;

    if (hr) {
      if (data.firstName !== undefined) updatePayload.firstName = data.firstName;
      if (data.lastName !== undefined) updatePayload.lastName = data.lastName;
      if (data.jobTitle !== undefined) updatePayload.jobTitle = data.jobTitle;
      if (data.departmentId !== undefined) updatePayload.departmentId = data.departmentId;
      if (data.managerId !== undefined) updatePayload.managerId = data.managerId || null;
      if (data.status !== undefined) updatePayload.status = data.status;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.update({
        where: { id },
        data: updatePayload,
        include: {
          department: true,
          user: { select: { email: true, role: true, isActive: true } },
        },
      });

      if (hr && (data.role !== undefined || data.status !== undefined)) {
        await tx.user.update({
          where: { id: target.userId },
          data: {
            ...(data.role ? { role: data.role } : {}),
            ...(data.status ? { isActive: data.status !== "TERMINATED" } : {}),
          },
        });
      }

      return emp;
    });

    if (hr && (data.role || data.status || data.departmentId)) {
      await recordAuditLog({
        actorId: session.userId,
        action: "EMPLOYEE_UPDATED",
        entityType: "Employee",
        entityId: id,
        metadata: {
          role: data.role,
          status: data.status,
          departmentId: data.departmentId,
        },
      });
    }

    return NextResponse.json({ employee: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden: HR access required", 403);

    const { id } = await context.params;
    const target = await prisma.employee.findUnique({ where: { id } });
    if (!target) throw new AppError("Employee not found", 404);

    await prisma.$transaction([
      prisma.employee.update({
        where: { id },
        data: { status: "TERMINATED" },
      }),
      prisma.user.update({
        where: { id: target.userId },
        data: { isActive: false },
      }),
    ]);

    await recordAuditLog({
      actorId: session.userId,
      action: "EMPLOYEE_OFFBOARDED",
      entityType: "Employee",
      entityId: id,
      metadata: { employeeCode: target.employeeCode },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
