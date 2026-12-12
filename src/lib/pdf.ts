import PDFDocument from "pdfkit";

interface PayslipPdfData {
  month: number;
  year: number;
  workingDays: number;
  unpaidDays: number;
  baseSalary: number;
  hraAllowance: number;
  transportAllowance: number;
  grossPay: number;
  taxDeduction: number;
  pfDeduction: number;
  unpaidDeduction: number;
  totalDeductions: number;
  netPay: number;
  employee: {
    employeeCode: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    department: { name: string };
  };
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export async function generatePayslipPdf(data: PayslipPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const monthName = MONTH_NAMES[data.month - 1] || String(data.month);

    // Header
    doc.fillColor("#1F4E46").fontSize(20).text("VELLUM HR", { align: "left" });
    doc
      .fillColor("#5A606A")
      .fontSize(10)
      .text(`Monthly Payslip — ${monthName} ${data.year}`, { align: "left" });

    doc.moveDown(1.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#E4E0D8").stroke();
    doc.moveDown(1);

    // Employee Summary
    doc.fillColor("#16191D").fontSize(11);
    doc.text(`Employee: ${data.employee.firstName} ${data.employee.lastName} (${data.employee.employeeCode})`);
    doc.text(`Title: ${data.employee.jobTitle} · Department: ${data.employee.department.name}`);
    doc.text(`Working Days: ${data.workingDays} · Unpaid Leave Days: ${data.unpaidDays}`);

    doc.moveDown(1.5);

    // Earnings
    doc.fillColor("#1F4E46").fontSize(12).text("Earnings");
    doc.moveDown(0.5);
    doc.fillColor("#16191D").fontSize(10);
    doc.text(`Base Salary: $${data.baseSalary.toFixed(2)}`);
    doc.text(`HRA Allowance: $${data.hraAllowance.toFixed(2)}`);
    doc.text(`Transport Allowance: $${data.transportAllowance.toFixed(2)}`);
    doc.fontSize(11).text(`Gross Pay: $${data.grossPay.toFixed(2)}`);

    doc.moveDown(1.2);

    // Deductions
    doc.fillColor("#A62626").fontSize(12).text("Deductions");
    doc.moveDown(0.5);
    doc.fillColor("#16191D").fontSize(10);
    doc.text(`Income Tax: $${data.taxDeduction.toFixed(2)}`);
    doc.text(`Provident Fund (PF): $${data.pfDeduction.toFixed(2)}`);
    doc.text(`Unpaid Leave Deduction: $${data.unpaidDeduction.toFixed(2)}`);
    doc.fontSize(11).text(`Total Deductions: $${data.totalDeductions.toFixed(2)}`);

    doc.moveDown(1.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#E4E0D8").stroke();
    doc.moveDown(1);

    // Net Pay
    doc.fillColor("#1F4E46").fontSize(16).text(`Net Pay: $${data.netPay.toFixed(2)}`);
    doc.moveDown(2);
    doc
      .fillColor("#8C929C")
      .fontSize(8)
      .text("This is a system-generated payslip from Vellum HR.", { align: "center" });

    doc.end();
  });
}
