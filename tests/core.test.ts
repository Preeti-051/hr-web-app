import { describe, it, expect } from "vitest";
import { encryptPII, decryptPII } from "../src/lib/crypto";
import { countWorkingDays } from "../src/lib/leave-utils";
import { calculatePayslip } from "../src/lib/payroll-utils";

describe("Vellum HR Core Domain Logic", () => {
  it("encrypts and decrypts sensitive PII with AES-256-GCM", () => {
    const secret = "+1-555-0199";
    const encrypted = encryptPII(secret);
    expect(encrypted).toBeTruthy();
    expect(encrypted).not.toBe(secret);
    expect(decryptPII(encrypted)).toBe(secret);
  });

  it("counts working days excluding weekends and public holidays", () => {
    // Mon Dec 14 to Fri Dec 18, 2026 (5 weekdays), with Dec 16 as a holiday -> 4 working days
    const holidays = new Set(["2026-12-16"]);
    const days = countWorkingDays(
      new Date("2026-12-14T00:00:00Z"),
      new Date("2026-12-18T00:00:00Z"),
      holidays
    );
    expect(days).toBe(4);
  });

  it("calculates monthly payroll with unpaid leave proration", () => {
    const result = calculatePayslip({
      baseSalary: 8000,
      hraAllowance: 1500,
      transportAllowance: 500,
      taxDeduction: 1200,
      pfDeduction: 400,
      workingDays: 20,
      unpaidDays: 2,
    });

    // Gross = 10000; 2 unpaid days out of 20 = 1000 deduction
    expect(result.grossPay).toBe(10000);
    expect(result.unpaidDeduction).toBe(1000);
    expect(result.totalDeductions).toBe(2600);
    expect(result.netPay).toBe(7400);
  });
});
