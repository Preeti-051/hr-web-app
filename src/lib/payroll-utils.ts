export interface PayrollCalculationInput {
  baseSalary: number;
  hraAllowance: number;
  transportAllowance: number;
  taxDeduction: number;
  pfDeduction: number;
  workingDays: number;
  unpaidDays: number;
}

export interface PayrollCalculationResult {
  grossPay: number;
  unpaidDeduction: number;
  totalDeductions: number;
  netPay: number;
}

export function calculatePayslip(input: PayrollCalculationInput): PayrollCalculationResult {
  const grossPay = round2(
    input.baseSalary + input.hraAllowance + input.transportAllowance
  );
  const safeWorkingDays = Math.max(1, input.workingDays);
  const clampedUnpaid = Math.max(0, Math.min(input.unpaidDays, safeWorkingDays));
  const unpaidDeduction = round2((grossPay / safeWorkingDays) * clampedUnpaid);
  const totalDeductions = round2(
    input.taxDeduction + input.pfDeduction + unpaidDeduction
  );
  const netPay = round2(Math.max(0, grossPay - totalDeductions));

  return {
    grossPay,
    unpaidDeduction,
    totalDeductions,
    netPay,
  };
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}
