import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { decryptPII, encryptPII, hashPassword } from "@/lib/crypto";
import { createEmployeeSchema } from "@/lib/validators/employee";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const departmentId = searchParams.get("departmentId") || "";
    const status = searchParams.get("status") || "";
    const role = searchParams.get("role") || "";

    const where: Record<string, unknown> = {};
    if (departmentId) where.departmentId = departmentId;
    if (status) where.status = status;
    if (role) where.user = { role };
    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { employeeCode: { contains: search } },
        { jobTitle: { contains: search } },
      ];
    }

    const employees = await prisma.employee.findMany({
      where,
      include: {
        department: true,
        user: { select: { email: true, role: true, isActive: true } },
        manager: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
      },
      orderBy: { employeeCode: "asc" },
    });

    const canViewSensitive = isHR(session.role);
    const formatted = employees.map((emp) => {
      const isSelfOrReport =
        emp.id === session.employeeId || emp.managerId === session.employeeId;
      const showPII = canViewSensitive || isSelfOrReport;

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
        department: emp.department,
        manager: emp.manager,
        joiningDate: emp.joiningDate,
        status: emp.status,
        phone: showPII ? decryptPII(emp.phoneEncrypted) : null,
        emergencyName: showPII ? emp.emergencyName : null,
        emergencyPhone: showPII ? decryptPII(emp.emergencyPhoneEncrypted) : null,
        emergencyRelation: showPII ? emp.emergencyRelation : null,
      };
    });

    return NextResponse.json({ employees: formatted });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden: HR access required", 403);

    const body = await req.json();
    const data = createEmployeeSchema.parse(body);

    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });
    if (existingEmail) throw new AppError("A user with this email already exists", 409);

    const existingCode = await prisma.employee.findUnique({
      where: { employeeCode: data.employeeCode.trim() },
    });
    if (existingCode) throw new AppError("Employee code already exists", 409);

    const passwordHash = await hashPassword(data.password || "Welcome123!");
    const currentYear = new Date().getFullYear();
    const policies = await prisma.leavePolicy.findMany();

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email.toLowerCase().trim(),
          passwordHash,
          role: data.role,
          isActive: data.status !== "TERMINATED",
        },
      });

      const employee = await tx.employee.create({
        data: {
          userId: user.id,
          employeeCode: data.employeeCode.trim(),
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          phoneEncrypted: encryptPII(data.phone),
          emergencyName: data.emergencyName || null,
          emergencyPhoneEncrypted: encryptPII(data.emergencyPhone),
          emergencyRelation: data.emergencyRelation || null,
          jobTitle: data.jobTitle.trim(),
          departmentId: data.departmentId,
          managerId: data.managerId || null,
          joiningDate: new Date(data.joiningDate),
          status: data.status,
        },
        include: {
          department: true,
          user: { select: { email: true, role: true, isActive: true } },
        },
      });

      if (policies.length > 0) {
        await tx.leaveBalance.createMany({
          data: policies.map((p) => ({
            employeeId: employee.id,
            leaveType: p.leaveType,
            year: currentYear,
            allocated: p.annualQuota,
            used: 0,
          })),
        });
      }

      return employee;
    });

    await recordAuditLog({
      actorId: session.userId,
      action: "EMPLOYEE_CREATED",
      entityType: "Employee",
      entityId: created.id,
      metadata: { employeeCode: created.employeeCode, role: data.role },
    });

    return NextResponse.json({ employee: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
