"use client";

import React, { useEffect, useState } from "react";
import { Clock, CalendarRange, Check, X, AlertCircle } from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";

interface AttendanceLogItem {
  id: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  ipAddress: string | null;
  status: string;
}

interface RegularizationItem {
  id: string;
  attendanceDate: string;
  requestedClockIn: string;
  requestedClockOut: string;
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

interface RosterEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  department: { name: string };
}

interface ShiftItem {
  id: string;
  employeeId: string;
  date: string;
  shiftName: string;
  startTime: string;
  endTime: string;
}

export function AttendanceClient({
  initialTodayLog,
  initialLogs,
  initialRegularizations,
  initialRosterEmployees,
  initialShifts,
  weekDates,
  currentRole,
  currentEmployeeId,
}: {
  initialTodayLog: AttendanceLogItem | null;
  initialLogs: AttendanceLogItem[];
  initialRegularizations: RegularizationItem[];
  initialRosterEmployees: RosterEmployee[];
  initialShifts: ShiftItem[];
  weekDates: string[];
  currentRole: string;
  currentEmployeeId: string | null;
}) {
  const { showToast } = useToast();
  const isManagerOrHR =
    currentRole === "SUPER_ADMIN" ||
    currentRole === "HR_MANAGER" ||
    currentRole === "DEPT_MANAGER";

  const [tab, setTab] = useState<"logs" | "roster" | "regularizations">("logs");
  const [todayLog, setTodayLog] = useState<AttendanceLogItem | null>(initialTodayLog);
  const [logs, setLogs] = useState<AttendanceLogItem[]>(initialLogs);
  const [regularizations, setRegularizations] =
    useState<RegularizationItem[]>(initialRegularizations);
  const [shifts, setShifts] = useState<ShiftItem[]>(initialShifts);
  const [clocking, setClocking] = useState(false);
  const [elapsed, setElapsed] = useState("00:00:00");

  // Regularization form drawer
  const [regOpen, setRegOpen] = useState(false);
  const [regForm, setRegForm] = useState({
    attendanceDate: new Date().toISOString().slice(0, 10),
    requestedClockIn: "09:00",
    requestedClockOut: "18:00",
    reason: "",
  });

  // Shift assign drawer
  const [shiftCell, setShiftCell] = useState<{
    employee: RosterEmployee;
    date: string;
  } | null>(null);
  const [shiftForm, setShiftForm] = useState({
    shiftName: "General Shift",
    startTime: "09:00",
    endTime: "18:00",
  });

  useEffect(() => {
    if (!todayLog?.clockIn || todayLog.clockOut) return;
    const start = new Date(todayLog.clockIn).getTime();
    const tick = () => {
      const diff = Math.max(0, Math.floor((Date.now() - start) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, "0");
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
      const s = String(diff % 60).padStart(2, "0");
      setElapsed(`${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [todayLog]);

  async function handleClock() {
    setClocking(true);
    try {
      const res = await fetch("/api/attendance/clock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: "Web Portal" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Clock action failed", "error");
        return;
      }
      showToast(
        data.action === "CLOCK_IN"
          ? "Clocked in successfully"
          : "Clocked out for today"
      );
      const refresh = await fetch("/api/attendance/clock");
      if (refresh.ok) {
        const d = await refresh.json();
        setTodayLog(d.todayLog);
        setLogs(d.logs);
      }
    } finally {
      setClocking(false);
    }
  }

  async function handleSubmitReg(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/attendance/regularizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(regForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to submit request", "error");
      return;
    }
    showToast("Regularization request submitted");
    setRegOpen(false);
    setRegForm({ ...regForm, reason: "" });
    const listRes = await fetch("/api/attendance/regularizations");
    if (listRes.ok) {
      const d = await listRes.json();
      setRegularizations(d.regularizations);
    }
  }

  async function handleReviewReg(id: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch(`/api/attendance/regularizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Action failed", "error");
      return;
    }
    showToast(`Regularization ${status.toLowerCase()}`);
    const listRes = await fetch("/api/attendance/regularizations");
    if (listRes.ok) {
      const d = await listRes.json();
      setRegularizations(d.regularizations);
    }
  }

  async function handleAssignShift(e: React.FormEvent) {
    e.preventDefault();
    if (!shiftCell) return;
    const res = await fetch("/api/shifts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: shiftCell.employee.id,
        date: shiftCell.date,
        ...shiftForm,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to assign shift", "error");
      return;
    }
    showToast("Shift assigned");
    setShiftCell(null);
    const listRes = await fetch(`/api/shifts?start=${weekDates[0]}`);
    if (listRes.ok) {
      const d = await listRes.json();
      setShifts(d.shifts);
    }
  }

  const clockedIn = !!todayLog?.clockIn && !todayLog?.clockOut;
  const clockedOut = !!todayLog?.clockOut;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#062654]">
            Attendance & Shift Roster
          </h1>
          <p className="text-sm text-[#3E587A] mt-0.5">
            Daily punch logs, weekly shift assignments, and missed-punch regularizations.
          </p>
        </div>
        <button
          onClick={() => setRegOpen(true)}
          className="rounded-md border border-[#D4E0EE] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#062654] hover:bg-[#DCE6F2]"
        >
          Request Regularization
        </button>
      </div>

      {/* Hero Clock-In Strip */}
      <div className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`h-11 w-11 rounded-full flex items-center justify-center ${
              clockedIn
                ? "bg-[#EAF0F7] text-[#2265A2]"
                : "bg-[#DCE6F2] text-[#2265A2]"
            }`}
          >
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3E587A]">
              Today · {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
            </p>
            <p className="text-lg font-semibold text-[#062654] font-mono-num mt-0.5">
              {clockedIn
                ? `Active Shift · ${elapsed}`
                : clockedOut
                ? `Completed · ${new Date(todayLog!.clockIn!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – ${new Date(todayLog!.clockOut!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                : "Not clocked in yet"}
            </p>
          </div>
        </div>

        <button
          onClick={handleClock}
          disabled={clocking || clockedOut}
          className={`h-10 px-6 rounded-md text-sm font-medium transition-colors disabled:opacity-50 ${
            clockedIn
              ? "bg-[#2265A2] text-white hover:bg-[#b25c2e]"
              : "bg-[#2265A2] text-white hover:bg-[#062654]"
          }`}
        >
          {clocking
            ? "Recording..."
            : clockedIn
            ? "Clock Out"
            : clockedOut
            ? "Completed Today"
            : "Clock In Now"}
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="flex gap-2 border-b border-[#D4E0EE]">
        {[
          { id: "logs", label: "My Attendance Logs" },
          { id: "roster", label: "Shift Roster Grid" },
          { id: "regularizations", label: `Regularizations (${regularizations.filter((r) => r.status === "PENDING").length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id
                ? "border-[#2265A2] text-[#2265A2]"
                : "border-transparent text-[#3E587A] hover:text-[#062654]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Logs */}
      {tab === "logs" && (
        logs.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No attendance logs yet"
            description="Your daily clock-in and clock-out timestamps will appear here."
          />
        ) : (
          <div className="overflow-hidden rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D4E0EE] bg-[#DCE6F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Clock In</th>
                  <th className="py-3 px-4">Clock Out</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4E0EE] text-sm">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 px-4 font-mono-num">
                      {new Date(l.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 font-mono-num">
                      {l.clockIn ? new Date(l.clockIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                    </td>
                    <td className="py-3 px-4 font-mono-num">
                      {l.clockOut ? new Date(l.clockOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-[#3E587A]">
                      {l.ipAddress || "—"}
                    </td>
                    <td className="py-3 px-4">
                      <StatusPill status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Tab 2: Shift Roster Grid */}
      {tab === "roster" && (
        <div className="overflow-x-auto rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#D4E0EE] bg-[#DCE6F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                <th className="py-3 px-4 sticky left-0 bg-[#DCE6F2]">Employee</th>
                {weekDates.map((d) => (
                  <th key={d} className="py-3 px-3 text-center font-mono-num">
                    {new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4E0EE] text-xs">
              {initialRosterEmployees.map((emp) => (
                <tr key={emp.id}>
                  <td className="py-3 px-4 sticky left-0 bg-[#FFFFFF] border-r border-[#D4E0EE]">
                    <p className="font-semibold text-[#062654]">
                      {emp.firstName} {emp.lastName}
                    </p>
                    <p className="text-[11px] text-[#3E587A]">{emp.department.name}</p>
                  </td>
                  {weekDates.map((d) => {
                    const match = shifts.find(
                      (s) => s.employeeId === emp.id && s.date.slice(0, 10) === d
                    );
                    return (
                      <td key={d} className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          disabled={!isManagerOrHR}
                          onClick={() => setShiftCell({ employee: emp, date: d })}
                          className={`w-full rounded-md border px-2 py-1.5 text-[11px] transition-colors ${
                            match
                              ? "border-[#7FADE0] bg-[#EAF0F7] text-[#2265A2] font-medium"
                              : "border-dashed border-[#D4E0EE] text-[#768CA8] hover:border-[#2265A2]"
                          } ${!isManagerOrHR ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {match ? (
                            <>
                              <div className="font-semibold truncate">{match.shiftName}</div>
                              <div className="font-mono-num text-[10px]">
                                {match.startTime}–{match.endTime}
                              </div>
                            </>
                          ) : isManagerOrHR ? (
                            "+ Assign"
                          ) : (
                            "—"
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Regularizations */}
      {tab === "regularizations" && (
        regularizations.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title="No regularization requests"
            description="Missed a clock-in or clock-out? Submit a correction request for manager approval."
          />
        ) : (
          <div className="space-y-3">
            {regularizations.map((r) => (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-[#062654]">
                      {r.employee.firstName} {r.employee.lastName}
                    </span>
                    <StatusPill status={r.status} />
                  </div>
                  <p className="text-xs font-mono-num text-[#3E587A] mt-1">
                    {new Date(r.attendanceDate).toLocaleDateString()} ·{" "}
                    {new Date(r.requestedClockIn).toISOString().slice(11, 16)} –{" "}
                    {new Date(r.requestedClockOut).toISOString().slice(11, 16)}
                  </p>
                  <p className="text-sm text-[#062654] mt-1">{r.reason}</p>
                </div>

                {isManagerOrHR &&
                  r.status === "PENDING" &&
                  r.employee.id !== currentEmployeeId && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleReviewReg(r.id, "APPROVED")}
                        className="inline-flex items-center gap-1 rounded-md bg-[#2265A2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#062654]"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleReviewReg(r.id, "REJECTED")}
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

      {/* Regularization Drawer */}
      <SlideOverDrawer
        open={regOpen}
        onClose={() => setRegOpen(false)}
        title="Request Attendance Regularization"
        subtitle="Routed to your reporting manager for approval."
      >
        <form onSubmit={handleSubmitReg} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={regForm.attendanceDate}
              onChange={(e) => setRegForm({ ...regForm, attendanceDate: e.target.value })}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Clock In *
              </label>
              <input
                type="time"
                required
                value={regForm.requestedClockIn}
                onChange={(e) =>
                  setRegForm({ ...regForm, requestedClockIn: e.target.value })
                }
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Clock Out *
              </label>
              <input
                type="time"
                required
                value={regForm.requestedClockOut}
                onChange={(e) =>
                  setRegForm({ ...regForm, requestedClockOut: e.target.value })
                }
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Reason *
            </label>
            <textarea
              required
              rows={3}
              value={regForm.reason}
              onChange={(e) => setRegForm({ ...regForm, reason: e.target.value })}
              placeholder="e.g., Forgot to clock out before client call"
              className="w-full rounded-md border border-[#D4E0EE] p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654]"
          >
            Submit Request
          </button>
        </form>
      </SlideOverDrawer>

      {/* Assign Shift Drawer */}
      <SlideOverDrawer
        open={!!shiftCell}
        onClose={() => setShiftCell(null)}
        title="Assign Shift"
        subtitle={
          shiftCell
            ? `${shiftCell.employee.firstName} ${shiftCell.employee.lastName} · ${shiftCell.date}`
            : undefined
        }
      >
        <form onSubmit={handleAssignShift} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Shift Name
            </label>
            <select
              value={shiftForm.shiftName}
              onChange={(e) => setShiftForm({ ...shiftForm, shiftName: e.target.value })}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
            >
              <option value="General Shift">General Shift</option>
              <option value="Morning Shift">Morning Shift</option>
              <option value="Evening Shift">Evening Shift</option>
              <option value="Remote Core">Remote Core</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={shiftForm.startTime}
                onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                End Time
              </label>
              <input
                type="time"
                value={shiftForm.endTime}
                onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654]"
          >
            Save Shift Assignment
          </button>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
