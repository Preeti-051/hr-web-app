"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Shield, Megaphone, Plus } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

interface Dept {
  id: string;
  name: string;
  code: string;
  _count: { employees: number };
}

interface Policy {
  id: string;
  leaveType: string;
  annualQuota: number;
}

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  metadataJson: string | null;
  createdAt: string;
  actor: { email: string };
}

export function SettingsClient({
  departments,
  policies,
  auditLogs,
}: {
  departments: Dept[];
  policies: Policy[];
  auditLogs: AuditItem[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  async function handleAddDept(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "DEPARTMENT", name: deptName, code: deptCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to add department", "error");
      return;
    }
    showToast("Department created");
    setDeptName("");
    setDeptCode("");
    router.refresh();
  }

  async function handleUpdatePolicy(leaveType: string, quota: number) {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "LEAVE_POLICY", leaveType, annualQuota: quota }),
    });
    if (!res.ok) {
      showToast("Failed to update policy", "error");
      return;
    }
    showToast(`${leaveType} policy updated`);
    router.refresh();
  }

  async function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "ANNOUNCEMENT", title: annTitle, body: annBody }),
    });
    if (!res.ok) {
      showToast("Failed to post announcement", "error");
      return;
    }
    showToast("Announcement published");
    setAnnTitle("");
    setAnnBody("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#062654]">
          Settings & Audit Ledger
        </h1>
        <p className="text-sm text-[#3E587A] mt-0.5">
          Configure departments, annual leave quotas, announcements, and inspect immutable audit logs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Departments */}
        <div className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#2265A2]" />
            <h2 className="text-sm font-semibold text-[#062654]">Departments</h2>
          </div>
          <div className="divide-y divide-[#D4E0EE] text-sm">
            {departments.map((d) => (
              <div key={d.id} className="py-2.5 flex items-center justify-between">
                <span>
                  <span className="font-medium text-[#062654]">{d.name}</span>{" "}
                  <span className="font-mono-num text-xs text-[#3E587A]">({d.code})</span>
                </span>
                <span className="text-xs font-mono-num text-[#3E587A]">
                  {d._count.employees} member(s)
                </span>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddDept} className="flex gap-2 pt-2">
            <input
              required
              placeholder="Department name"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              className="flex-1 h-9 rounded-md border border-[#D4E0EE] px-3 text-sm"
            />
            <input
              required
              placeholder="CODE"
              value={deptCode}
              onChange={(e) => setDeptCode(e.target.value)}
              className="w-24 h-9 rounded-md border border-[#D4E0EE] px-3 text-sm font-mono-num uppercase"
            />
            <button
              type="submit"
              className="h-9 px-3 rounded-md bg-[#2265A2] text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </div>

        {/* Leave Policies */}
        <div className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#062654]">Annual Leave Quotas</h2>
          <div className="space-y-3">
            {policies.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#062654]">{p.leaveType}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    defaultValue={p.annualQuota}
                    min={0}
                    max={365}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val !== p.annualQuota) handleUpdatePolicy(p.leaveType, val);
                    }}
                    className="w-20 h-9 rounded-md border border-[#D4E0EE] px-2.5 text-sm font-mono-num text-right"
                  />
                  <span className="text-xs text-[#3E587A]">days/yr</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Publish Announcement */}
      <form
        onSubmit={handlePostAnnouncement}
        className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-[#2265A2]" />
          <h2 className="text-sm font-semibold text-[#062654]">Publish Company Announcement</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            required
            placeholder="Announcement headline"
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            className="h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
          />
          <input
            required
            placeholder="Message body..."
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            className="md:col-span-2 h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
          />
        </div>
        <button
          type="submit"
          className="h-9 px-4 rounded-md bg-[#2265A2] text-white text-xs font-medium hover:bg-[#062654]"
        >
          Publish Announcement
        </button>
      </form>

      {/* Audit Log */}
      <div className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-[#D4E0EE]">
          <Shield className="h-4 w-4 text-[#2265A2]" />
          <h2 className="text-sm font-semibold text-[#062654]">Immutable Audit Trail</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#D4E0EE] bg-[#DCE6F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Actor</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Entity</th>
                <th className="py-2.5 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4E0EE]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-mono-num text-[#3E587A] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-[#062654]">{log.actor.email}</td>
                  <td className="py-2.5 px-4 font-mono-num font-semibold text-[#2265A2]">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4 text-[#3E587A]">
                    {log.entityType} ({log.entityId.slice(0, 8)})
                  </td>
                  <td className="py-2.5 px-4 font-mono-num text-[#3E587A] max-w-xs truncate">
                    {log.metadataJson || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
