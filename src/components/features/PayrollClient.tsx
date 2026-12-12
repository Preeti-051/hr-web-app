"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Receipt, Play, Download, Edit3 } from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";

interface PayslipRow {
  id: string;
  month: number;
  year: number;
  workingDays: number;
  unpaidDays: number;
  grossPay: number;
  totalDeductions: number;
  netPay: number;
  status: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
  };
}

interface StructureRow {
  id: string;
  employeeId: string;
  baseSalary: number;
  hraAllowance: number;
  transportAllowance: number;
  taxDeduction: number;
  pfDeduction: number;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
  };
}

export function PayrollClient({
  payslips,
  structures,
  isHR,
}: {
  payslips: PayslipRow[];
  structures: StructureRow[];
  isHR: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [tab, setTab] = useState<"payslips" | "structures">("payslips");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [running, setRunning] = useState(false);

  const [editing, setEditing] = useState<StructureRow | null>(null);
  const [salForm, setSalForm] = useState({
    baseSalary: 0,
    hraAllowance: 0,
    transportAllowance: 0,
    taxDeduction: 0,
    pfDeduction: 0,
  });

  async function handleRunPayroll() {
    setRunning(true);
    try {
      const res = await fetch("/api/payroll/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, year }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Payroll run failed", "error");
        return;
      }
      showToast(`Generated ${data.count} payslip(s) for ${month}/${year}`);
      router.refresh();
    } finally {
      setRunning(false);
    }
  }

  function openEdit(st: StructureRow) {
    setEditing(st);
    setSalForm({
      baseSalary: st.baseSalary,
      hraAllowance: st.hraAllowance,
      transportAllowance: st.transportAllowance,
      taxDeduction: st.taxDeduction,
      pfDeduction: st.pfDeduction,
    });
  }

  async function handleSaveStructure(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/payroll/structures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: editing.employeeId,
        ...salForm,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Update failed", "error");
      return;
    }
    showToast("Salary structure updated");
    setEditing(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#062654]">
            Payroll & Compensation
          </h1>
          <p className="text-sm text-[#3E587A] mt-0.5">
            {isHR
              ? "Manage salary structures, run monthly payroll, and export PDF payslips."
              : "View and download your monthly itemized PDF payslips."}
          </p>
        </div>

        {isHR && (
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="h-10 rounded-md border border-[#D4E0EE] bg-white px-3 text-sm"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Month {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-24 h-10 rounded-md border border-[#D4E0EE] bg-white px-3 text-sm font-mono-num"
            />
            <button
              onClick={handleRunPayroll}
              disabled={running}
              className="inline-flex items-center gap-2 h-10 rounded-md bg-[#2265A2] px-4 text-sm font-medium text-white hover:bg-[#062654] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {running ? "Running..." : "Run Payroll"}
            </button>
          </div>
        )}
      </div>

      {isHR && (
        <div className="flex gap-2 border-b border-[#D4E0EE]">
          <button
            onClick={() => setTab("payslips")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 ${
              tab === "payslips"
                ? "border-[#2265A2] text-[#2265A2]"
                : "border-transparent text-[#3E587A]"
            }`}
          >
            Generated Payslips ({payslips.length})
          </button>
          <button
            onClick={() => setTab("structures")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 ${
              tab === "structures"
                ? "border-[#2265A2] text-[#2265A2]"
                : "border-transparent text-[#3E587A]"
            }`}
          >
            Salary Structures ({structures.length})
          </button>
        </div>
      )}

      {tab === "payslips" && (
        payslips.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No payslips generated yet"
            description={
              isHR
                ? "Select a month and click Run Payroll above to generate itemized PDF payslips."
                : "Your monthly payslips will appear here once HR finalizes payroll."
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D4E0EE] bg-[#DCE6F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4 text-right">Gross Pay</th>
                  <th className="py-3 px-4 text-right">Deductions</th>
                  <th className="py-3 px-4 text-right">Net Pay</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4E0EE] text-sm">
                {payslips.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-4 font-mono-num">
                      {p.year}-{String(p.month).padStart(2, "0")}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-[#062654]">
                        {p.employee.firstName} {p.employee.lastName}
                      </span>{" "}
                      <span className="text-xs font-mono-num text-[#3E587A]">
                        ({p.employee.employeeCode})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">
                      ${p.grossPay.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#A62626]">
                      -${p.totalDeductions.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#2265A2]">
                      ${p.netPay.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusPill status={p.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={`/api/payroll/payslips/${p.id}/pdf`}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4E0EE] px-2.5 py-1 text-xs font-medium text-[#062654] hover:bg-[#EAF0F7]"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {tab === "structures" && isHR && (
        <div className="overflow-x-auto rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D4E0EE] bg-[#DCE6F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4 text-right">Base</th>
                <th className="py-3 px-4 text-right">HRA</th>
                <th className="py-3 px-4 text-right">Transport</th>
                <th className="py-3 px-4 text-right">Tax + PF</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4E0EE] text-sm">
              {structures.map((st) => (
                <tr key={st.id}>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#062654]">
                      {st.employee.firstName} {st.employee.lastName}
                    </p>
                    <p className="text-xs text-[#3E587A]">
                      {st.employee.employeeCode} · {st.employee.jobTitle}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num">
                    ${st.baseSalary.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num">
                    ${st.hraAllowance.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num">
                    ${st.transportAllowance.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#3E587A]">
                    ${(st.taxDeduction + st.pfDeduction).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => openEdit(st)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4E0EE] px-2.5 py-1 text-xs font-medium hover:bg-[#EAF0F7]"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Salary Drawer */}
      <SlideOverDrawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Salary Structure"
        subtitle={
          editing
            ? `${editing.employee.firstName} ${editing.employee.lastName} (${editing.employee.employeeCode})`
            : undefined
        }
      >
        <form onSubmit={handleSaveStructure} className="space-y-4">
          {[
            { key: "baseSalary", label: "Base Salary ($)" },
            { key: "hraAllowance", label: "HRA Allowance ($)" },
            { key: "transportAllowance", label: "Transport Allowance ($)" },
            { key: "taxDeduction", label: "Tax Deduction ($)" },
            { key: "pfDeduction", label: "Provident Fund ($)" },
          ].map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                {f.label}
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={salForm[f.key as keyof typeof salForm]}
                onChange={(e) =>
                  setSalForm({ ...salForm, [f.key]: Number(e.target.value) })
                }
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm font-mono-num"
              />
            </div>
          ))}
          <button
            type="submit"
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654]"
          >
            Save Salary Structure
          </button>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
