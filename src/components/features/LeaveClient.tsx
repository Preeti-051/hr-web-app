"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, Plus, Check, X, Sparkles } from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";
import { countWorkingDays } from "@/lib/leave-utils";

interface BalanceItem {
  id: string;
  leaveType: string;
  year: number;
  allocated: number;
  used: number;
}

interface LeaveReqItem {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: string;
  reviewComment: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
}

interface HolidayItem {
  id: string;
  name: string;
  date: string;
  isOptional: boolean;
}

export function LeaveClient({
  initialBalances,
  initialRequests,
  initialHolidays,
  currentRole,
  currentEmployeeId,
}: {
  initialBalances: BalanceItem[];
  initialRequests: LeaveReqItem[];
  initialHolidays: HolidayItem[];
  currentRole: string;
  currentEmployeeId: string | null;
}) {
  const { showToast } = useToast();
  const isHR = currentRole === "SUPER_ADMIN" || currentRole === "HR_MANAGER";
  const isManagerOrHR = isHR || currentRole === "DEPT_MANAGER";

  const [balances, setBalances] = useState<BalanceItem[]>(initialBalances);
  const [requests, setRequests] = useState<LeaveReqItem[]>(initialRequests);
  const [holidays, setHolidays] = useState<HolidayItem[]>(initialHolidays);
  const [tab, setTab] = useState<"mine" | "approvals" | "holidays">(
    isManagerOrHR ? "approvals" : "mine"
  );

  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    leaveType: "CASUAL",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: "",
  });

  const [holidayOpen, setHolidayOpen] = useState(false);
  const [holidayForm, setHolidayForm] = useState({
    name: "",
    date: "",
    isOptional: false,
  });

  const holidaySet = useMemo(
    () => new Set(holidays.map((h) => h.date.slice(0, 10))),
    [holidays]
  );

  const previewDays = useMemo(() => {
    if (!form.startDate || !form.endDate) return 0;
    return countWorkingDays(
      new Date(`${form.startDate}T00:00:00Z`),
      new Date(`${form.endDate}T00:00:00Z`),
      holidaySet
    );
  }, [form.startDate, form.endDate, holidaySet]);

  async function refreshData() {
    const res = await fetch("/api/leaves");
    if (res.ok) {
      const data = await res.json();
      setBalances(data.balances);
      setRequests(data.requests);
      setHolidays(data.holidays);
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to apply for leave", "error");
        return;
      }
      showToast("Leave request submitted");
      setApplyOpen(false);
      setForm({ ...form, reason: "" });
      await refreshData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(id: string, status: "APPROVED" | "REJECTED") {
    const comment =
      status === "REJECTED"
        ? prompt("Optional rejection reason:") || undefined
        : undefined;
    const res = await fetch(`/api/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reviewComment: comment }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Action failed", "error");
      return;
    }
    showToast(`Leave ${status.toLowerCase()}`);
    await refreshData();
  }

  async function handleAddHoliday(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/holidays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(holidayForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to add holiday", "error");
      return;
    }
    showToast("Holiday added to calendar");
    setHolidayOpen(false);
    setHolidayForm({ name: "", date: "", isOptional: false });
    await refreshData();
  }

  const myRequests = requests.filter((r) => r.employee.id === currentEmployeeId);
  const approvalQueue = requests.filter((r) => r.employee.id !== currentEmployeeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#062654]">
            Leave & Holidays
          </h1>
          <p className="text-sm text-[#3E587A] mt-0.5">
            Track annual leave quotas, submit requests, and view company holidays.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isHR && (
            <button
              onClick={() => setHolidayOpen(true)}
              className="rounded-md border border-[#D4E0EE] bg-[#FFFFFF] px-3.5 py-2 text-sm font-medium text-[#062654] hover:bg-[#DCE6F2]"
            >
              + Add Holiday
            </button>
          )}
          <button
            onClick={() => setApplyOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-[#2265A2] px-4 py-2 text-sm font-medium text-white hover:bg-[#062654]"
          >
            <Plus className="h-4 w-4" />
            Apply Leave
          </button>
        </div>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {balances.map((b) => {
          const remaining = b.allocated - b.used;
          const pct = b.allocated > 0 ? Math.min(100, (b.used / b.allocated) * 100) : 0;
          return (
            <div
              key={b.id}
              className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                  {b.leaveType} Leave
                </span>
                <span className="text-xs font-mono-num text-[#3E587A]">
                  {b.used}/{b.allocated}
                </span>
              </div>
              <p className="text-3xl font-semibold font-mono-num text-[#062654]">
                {remaining}
                <span className="text-xs font-normal text-[#3E587A] ml-1.5">days left</span>
              </p>
              <div className="h-1.5 w-full rounded-full bg-[#DCE6F2] overflow-hidden">
                <div
                  className="h-full bg-[#2265A2] rounded-full"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#D4E0EE]">
        {isManagerOrHR && (
          <button
            onClick={() => setTab("approvals")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === "approvals"
                ? "border-[#2265A2] text-[#2265A2]"
                : "border-transparent text-[#3E587A]"
            }`}
          >
            Team Approvals ({approvalQueue.filter((r) => r.status === "PENDING").length})
          </button>
        )}
        <button
          onClick={() => setTab("mine")}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === "mine"
              ? "border-[#2265A2] text-[#2265A2]"
              : "border-transparent text-[#3E587A]"
          }`}
        >
          My Requests ({myRequests.length})
        </button>
        <button
          onClick={() => setTab("holidays")}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === "holidays"
              ? "border-[#2265A2] text-[#2265A2]"
              : "border-transparent text-[#3E587A]"
          }`}
        >
          Holiday Calendar ({holidays.length})
        </button>
      </div>

      {tab === "approvals" && isManagerOrHR && (
        approvalQueue.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No team leave requests"
            description="Pending and past leave requests from your team will appear here."
          />
        ) : (
          <div className="space-y-3">
            {approvalQueue.map((r) => (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-semibold text-[#062654]">
                      {r.employee.firstName} {r.employee.lastName}
                    </span>
                    <span className="text-xs font-mono-num text-[#3E587A]">
                      {r.leaveType} · {r.totalDays} day(s)
                    </span>
                    <StatusPill status={r.status} />
                  </div>
                  <p className="text-xs font-mono-num text-[#3E587A] mt-1">
                    {new Date(r.startDate).toLocaleDateString()} →{" "}
                    {new Date(r.endDate).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-[#062654] mt-1">{r.reason}</p>
                </div>

                {r.status === "PENDING" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleReview(r.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-md bg-[#2265A2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#062654]"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleReview(r.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-md border border-[#F2C6C3] bg-[#FCECEB] px-3 py-1.5 text-xs font-medium text-[#A62626]"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {tab === "mine" && (
        myRequests.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No leave requests yet"
            description="Apply for time off when you need it — working days exclude weekends and holidays automatically."
          />
        ) : (
          <div className="space-y-3">
            {myRequests.map((r) => (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-[#062654]">
                      {r.leaveType} Leave ({r.totalDays} day{r.totalDays === 1 ? "" : "s"})
                    </span>
                    <StatusPill status={r.status} />
                  </div>
                  <p className="text-xs font-mono-num text-[#3E587A] mt-1">
                    {new Date(r.startDate).toLocaleDateString()} →{" "}
                    {new Date(r.endDate).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-[#062654] mt-1">{r.reason}</p>
                  {r.reviewComment && (
                    <p className="text-xs text-[#3E587A] mt-1 italic">
                      Reviewer note: {r.reviewComment}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === "holidays" && (
        <div className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] divide-y divide-[#D4E0EE]">
          {holidays.map((h) => (
            <div key={h.id} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Sparkles className="h-4 w-4 text-[#2265A2]" />
                <div>
                  <p className="text-sm font-semibold text-[#062654]">{h.name}</p>
                  <p className="text-xs font-mono-num text-[#3E587A]">
                    {new Date(h.date).toLocaleDateString(undefined, {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                {h.isOptional ? "Optional" : "Public Holiday"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Apply Leave Drawer */}
      <SlideOverDrawer
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Apply for Leave"
        subtitle="Automatically excludes weekends and public holidays."
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Leave Type
            </label>
            <select
              value={form.leaveType}
              onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
            >
              <option value="CASUAL">Casual Leave</option>
              <option value="SICK">Sick Leave</option>
              <option value="EARNED">Earned / Privilege Leave</option>
              <option value="UNPAID">Unpaid Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                End Date *
              </label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
          </div>

          <div className="rounded-md bg-[#DCE6F2] px-3.5 py-2.5 text-xs text-[#062654] flex items-center justify-between">
            <span>Calculated Working Days</span>
            <span className="font-mono-num font-semibold text-sm">{previewDays} day(s)</span>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Reason *
            </label>
            <textarea
              required
              rows={3}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Brief reason for time off..."
              className="w-full rounded-md border border-[#D4E0EE] p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || previewDays <= 0}
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Leave Request"}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Add Holiday Drawer */}
      <SlideOverDrawer
        open={holidayOpen}
        onClose={() => setHolidayOpen(false)}
        title="Add Company Holiday"
      >
        <form onSubmit={handleAddHoliday} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Holiday Name *
            </label>
            <input
              required
              value={holidayForm.name}
              onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={holidayForm.date}
              onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[#062654]">
            <input
              type="checkbox"
              checked={holidayForm.isOptional}
              onChange={(e) =>
                setHolidayForm({ ...holidayForm, isOptional: e.target.checked })
              }
            />
            Optional / Floating Holiday
          </label>
          <button
            type="submit"
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654]"
          >
            Save Holiday
          </button>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
