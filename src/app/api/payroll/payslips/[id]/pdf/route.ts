import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { generatePayslipPdf } from "@/lib/pdf";
import { AppError, handleApiError } from "@/lib/api-error";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    const { id } = await context.params;

    const payslip = await prisma.payslip.findUnique({
      where: { id },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            jobTitle: true,
            department: { select: { name: true } },
          },
        },
      },
    });
    if (!payslip) throw new AppError("Payslip not found", 404);

    if (payslip.employeeId !== session.employeeId && !isHR(session.role)) {
      throw new AppError("Forbidden", 403);
    }

    const pdfBuffer = await generatePayslipPdf(payslip);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="payslip-${payslip.employee.employeeCode}-${payslip.year}-${String(payslip.month).padStart(2, "0")}.pdf"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
