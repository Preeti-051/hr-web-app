"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Users,
  Mail,
  Phone,
  Building2,
  Calendar,
  ShieldAlert,
  FileText,
  Download,
} from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";

export interface EmployeeRow {
  id: string;
  userId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
  jobTitle: string;
  department: { id: string; name: string; code: string };
  manager: { id: string; firstName: string; lastName: string; employeeCode: string } | null;
  joiningDate: string;
  status: string;
  phone: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  emergencyRelation: string | null;
}

interface DepartmentOption {
  id: string;
  name: string;
  code: string;
}

interface DocItem {
  id: string;
  title: string;
  category: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export function PeopleClient({
  initialEmployees,
  departments,
  currentRole,
  currentEmployeeId,
}: {
  initialEmployees: EmployeeRow[];
  departments: DepartmentOption[];
  currentRole: string;
  currentEmployeeId: string | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const isHR = currentRole === "SUPER_ADMIN" || currentRole === "HR_MANAGER";

  const [employees, setEmployees] = useState<EmployeeRow[]>(initialEmployees);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [selectedEmp, setSelectedEmp] = useState<EmployeeRow | null>(null);
  const [empDocs, setEmpDocs] = useState<DocItem[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Add Employee form state
  const [form, setForm] = useState({
    employeeCode: "",
    firstName: "",
    lastName: "",
    email: "",
    password: "Welcome123!",
    role: "EMPLOYEE",
    jobTitle: "",
    departmentId: departments[0]?.id || "",
    managerId: "",
    joiningDate: new Date().toISOString().slice(0, 10),
    status: "ACTIVE",
    phone: "",
    emergencyName: "",
    emergencyPhone: "",
    emergencyRelation: "",
  });

  // Edit profile state
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    jobTitle: "",
    departmentId: "",
    status: "ACTIVE",
    role: "EMPLOYEE",
    phone: "",
    emergencyName: "",
    emergencyPhone: "",
    emergencyRelation: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter && e.department.id !== deptFilter) return false;
      if (statusFilter && e.status !== statusFilter) return false;
      if (roleFilter && e.role !== roleFilter) return false;
      if (q) {
        const hay = `${e.firstName} ${e.lastName} ${e.employeeCode} ${e.jobTitle} ${e.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [employees, search, deptFilter, statusFilter, roleFilter]);

  async function refreshList() {
    const res = await fetch("/api/employees");
    if (res.ok) {
      const data = await res.json();
      setEmployees(data.employees);
    }
    router.refresh();
  }

  async function openProfile(emp: EmployeeRow) {
    setSelectedEmp(emp);
    setEditMode(false);
    setEditForm({
      jobTitle: emp.jobTitle,
      departmentId: emp.department.id,
      status: emp.status,
      role: emp.role,
      phone: emp.phone || "",
      emergencyName: emp.emergencyName || "",
      emergencyPhone: emp.emergencyPhone || "",
      emergencyRelation: emp.emergencyRelation || "",
    });
    if (isHR || emp.id === currentEmployeeId) {
      const res = await fetch(`/api/documents?employeeId=${emp.id}`);
      if (res.ok) {
        const d = await res.json();
        setEmpDocs(d.documents || []);
      }
    } else {
      setEmpDocs([]);
    }
  }

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          managerId: form.managerId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to add employee", "error");
        return;
      }
      showToast("Employee onboarded successfully");
      setAddOpen(false);
      setForm({
        ...form,
        employeeCode: "",
        firstName: "",
        lastName: "",
        email: "",
        jobTitle: "",
        phone: "",
        emergencyName: "",
        emergencyPhone: "",
        emergencyRelation: "",
      });
      await refreshList();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEmp) return;
    setSubmitting(true);
    try {
      const payload = isHR
        ? editForm
        : {
            phone: editForm.phone,
            emergencyName: editForm.emergencyName,
            emergencyPhone: editForm.emergencyPhone,
            emergencyRelation: editForm.emergencyRelation,
          };
      const res = await fetch(`/api/employees/${selectedEmp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Update failed", "error");
        return;
      }
      showToast("Profile updated");
      setEditMode(false);
      await refreshList();
      setSelectedEmp(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOffboard(emp: EmployeeRow) {
    if (!confirm(`Deactivate and offboard ${emp.firstName} ${emp.lastName}?`)) return;
    const res = await fetch(`/api/employees/${emp.id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Failed to offboard employee", "error");
      return;
    }
    showToast(`${emp.firstName} ${emp.lastName} marked as Terminated`);
    setSelectedEmp(null);
    await refreshList();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#062654]">
            People Directory
          </h1>
          <p className="text-sm text-[#3E587A] mt-0.5">
            {employees.length} team members across {departments.length} departments
          </p>
        </div>

        {isHR && (
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-[#2265A2] px-4 py-2 text-sm font-medium text-white hover:bg-[#062654] transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Add Employee
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-4">
        <div className="lg:col-span-2 relative">
          <Search className="h-4 w-4 text-[#768CA8] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, title, or email..."
            className="w-full h-10 rounded-md border border-[#D4E0EE] pl-9 pr-3 text-sm focus:border-[#2265A2] focus:outline-none"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="h-10 rounded-md border border-[#D4E0EE] bg-[#FFFFFF] px-3 text-sm text-[#062654] focus:border-[#2265A2] focus:outline-none"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-md border border-[#D4E0EE] bg-[#FFFFFF] px-3 text-sm text-[#062654] focus:border-[#2265A2] focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="HR_MANAGER">HR Manager</option>
          <option value="DEPT_MANAGER">Dept Manager</option>
          <option value="EMPLOYEE">Employee</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-[#D4E0EE] bg-[#FFFFFF] px-3 text-sm text-[#062654] focus:border-[#2265A2] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PROBATION">Probation</option>
          <option value="ON_LEAVE">On Leave</option>
          <option value="TERMINATED">Terminated</option>
        </select>
      </div>

      {/* Directory Table (Desktop) / Cards (Mobile) */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching employees"
          description="Try clearing your search or adjusting department, role, and status filters."
        />
      ) : (
        <>
          <div className="hidden md:block overflow-hidden rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D4E0EE] bg-[#DCE6F2]/60 text-[11px] font-semibold uppercase tracking-wider text-[#3E587A]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Manager</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4E0EE] text-sm">
                {filtered.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => openProfile(emp)}
                    className="cursor-pointer hover:bg-[#EAF0F7] transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-num text-xs font-medium text-[#3E587A]">
                      {emp.employeeCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#062654]">
                        {emp.firstName} {emp.lastName}
                      </p>
                      <p className="text-xs text-[#3E587A]">{emp.jobTitle}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#062654]">{emp.department.name}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#3E587A]">
                      {emp.role.replace(/_/g, " ")}
                    </td>
                    <td className="py-3.5 px-4 text-[#3E587A]">
                      {emp.manager
                        ? `${emp.manager.firstName} ${emp.manager.lastName}`
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusPill status={emp.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {filtered.map((emp) => (
              <div
                key={emp.id}
                onClick={() => openProfile(emp)}
                className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-4 space-y-2 cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-mono-num text-xs text-[#3E587A]">{emp.employeeCode}</p>
                    <p className="font-semibold text-[#062654]">
                      {emp.firstName} {emp.lastName}
                    </p>
                    <p className="text-xs text-[#3E587A]">{emp.jobTitle}</p>
                  </div>
                  <StatusPill status={emp.status} />
                </div>
                <div className="flex items-center justify-between text-xs text-[#3E587A] pt-1 border-t border-[#D4E0EE]">
                  <span>{emp.department.name}</span>
                  <span>{emp.role.replace(/_/g, " ")}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Profile Slide-Over Drawer */}
      <SlideOverDrawer
        open={!!selectedEmp}
        onClose={() => setSelectedEmp(null)}
        title={selectedEmp ? `${selectedEmp.firstName} ${selectedEmp.lastName}` : ""}
        subtitle={
          selectedEmp
            ? `${selectedEmp.employeeCode} · ${selectedEmp.jobTitle}`
            : undefined
        }
        wide
      >
        {selectedEmp && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <StatusPill status={selectedEmp.status} />
              <div className="flex items-center gap-2">
                {(isHR || selectedEmp.id === currentEmployeeId) && (
                  <button
                    onClick={() => setEditMode(!editMode)}
                    className="rounded-md border border-[#D4E0EE] px-3 py-1.5 text-xs font-medium text-[#062654] hover:bg-[#DCE6F2]"
                  >
                    {editMode ? "Cancel Edit" : "Edit Details"}
                  </button>
                )}
                {isHR && selectedEmp.status !== "TERMINATED" && (
                  <button
                    onClick={() => handleOffboard(selectedEmp)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#F2C6C3] bg-[#FCECEB] px-3 py-1.5 text-xs font-medium text-[#A62626] hover:bg-[#f9dedc]"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Offboard
                  </button>
                )}
              </div>
            </div>

            {editMode ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                {isHR && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                        Job Title
                      </label>
                      <input
                        value={editForm.jobTitle}
                        onChange={(e) => setEditForm({ ...editForm, jobTitle: e.target.value })}
                        className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                        Department
                      </label>
                      <select
                        value={editForm.departmentId}
                        onChange={(e) =>
                          setEditForm({ ...editForm, departmentId: e.target.value })
                        }
                        className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
                      >
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                        Role
                      </label>
                      <select
                        value={editForm.role}
                        onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                        className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
                      >
                        <option value="EMPLOYEE">Employee</option>
                        <option value="DEPT_MANAGER">Dept Manager</option>
                        <option value="HR_MANAGER">HR Manager</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                        Employment Status
                      </label>
                      <select
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="PROBATION">Probation</option>
                        <option value="ON_LEAVE">On Leave</option>
                        <option value="TERMINATED">Terminated</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                      Phone (Encrypted at Rest)
                    </label>
                    <input
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                      Emergency Contact Name
                    </label>
                    <input
                      value={editForm.emergencyName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, emergencyName: e.target.value })
                      }
                      className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                      Emergency Phone
                    </label>
                    <input
                      value={editForm.emergencyPhone}
                      onChange={(e) =>
                        setEditForm({ ...editForm, emergencyPhone: e.target.value })
                      }
                      className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                      Relationship
                    </label>
                    <input
                      value={editForm.emergencyRelation}
                      onChange={(e) =>
                        setEditForm({ ...editForm, emergencyRelation: e.target.value })
                      }
                      className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[#2265A2] px-4 py-2 text-sm font-medium text-white hover:bg-[#062654] disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </form>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-[#D4E0EE] bg-[#EAF0F7]/60 p-4 text-sm">
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-[#3E587A]" />
                    <span>{selectedEmp.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Building2 className="h-4 w-4 text-[#3E587A]" />
                    <span>{selectedEmp.department.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Calendar className="h-4 w-4 text-[#3E587A]" />
                    <span>
                      Joined {new Date(selectedEmp.joiningDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-[#3E587A]" />
                    <span>{selectedEmp.phone || "Restricted / Not set"}</span>
                  </div>
                </div>

                {(selectedEmp.emergencyName || selectedEmp.emergencyPhone) && (
                  <div className="rounded-lg border border-[#D4E0EE] p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3E587A] mb-2">
                      Emergency Contact
                    </h3>
                    <p className="text-sm font-medium text-[#062654]">
                      {selectedEmp.emergencyName}{" "}
                      {selectedEmp.emergencyRelation && (
                        <span className="text-[#3E587A] font-normal">
                          ({selectedEmp.emergencyRelation})
                        </span>
                      )}
                    </p>
                    <p className="text-xs font-mono-num text-[#3E587A] mt-0.5">
                      {selectedEmp.emergencyPhone || "—"}
                    </p>
                  </div>
                )}

                {(isHR || selectedEmp.id === currentEmployeeId) && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3E587A]">
                      Employee Documents
                    </h3>
                    {empDocs.length === 0 ? (
                      <p className="text-xs text-[#3E587A]">
                        No documents uploaded yet. Upload via the Documents Vault tab.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#D4E0EE] rounded-lg border border-[#D4E0EE]">
                        {empDocs.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4 w-4 text-[#2265A2] shrink-0" />
                              <div className="truncate">
                                <p className="font-medium text-[#062654] truncate">
                                  {doc.title}
                                </p>
                                <p className="text-[11px] text-[#3E587A]">
                                  {doc.category.replace(/_/g, " ")} ·{" "}
                                  {Math.round(doc.sizeBytes / 1024)} KB
                                </p>
                              </div>
                            </div>
                            <a
                              href={`/api/documents/${doc.id}/download`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#2265A2] hover:underline"
                            >
                              <Download className="h-3.5 w-3.5" /> Download
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </SlideOverDrawer>

      {/* Add Employee Slide-Over Drawer */}
      <SlideOverDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Onboard New Employee"
        subtitle="Creates user credentials, employee record, and annual leave quotas."
        wide
      >
        <form onSubmit={handleCreateEmployee} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Employee Code *
              </label>
              <input
                required
                placeholder="VLM-006"
                value={form.employeeCode}
                onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                placeholder="jordan@vellumhr.local"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                First Name *
              </label>
              <input
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Last Name *
              </label>
              <input
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Job Title *
              </label>
              <input
                required
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Department *
              </label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
              >
                <option value="EMPLOYEE">Employee</option>
                <option value="DEPT_MANAGER">Dept Manager</option>
                <option value="HR_MANAGER">HR Manager</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Reporting Manager
              </label>
              <select
                value={form.managerId}
                onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
              >
                <option value="">None</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.firstName} {e.lastName} ({e.employeeCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Joining Date *
              </label>
              <input
                type="date"
                required
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Initial Password *
              </label>
              <input
                type="text"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-md border border-[#D4E0EE] px-4 py-2 text-sm font-medium text-[#3E587A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-[#2265A2] px-4 py-2 text-sm font-medium text-white hover:bg-[#062654] disabled:opacity-50"
            >
              {submitting ? "Onboarding..." : "Create Employee"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
