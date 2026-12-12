"use client";

import React, { useState } from "react";
import { Upload, FileText, Download, FolderLock } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";

interface DocumentRow {
  id: string;
  title: string;
  category: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
}

interface EmployeeOption {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

export function DocumentsClient({
  initialDocs,
  employees,
  isHR,
  currentEmployeeId,
}: {
  initialDocs: DocumentRow[];
  employees: EmployeeOption[];
  isHR: boolean;
  currentEmployeeId: string | null;
}) {
  const { showToast } = useToast();
  const [docs, setDocs] = useState<DocumentRow[]>(initialDocs);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("ID_PROOF");
  const [employeeId, setEmployeeId] = useState(currentEmployeeId || employees[0]?.id || "");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      showToast("Please select a PDF, PNG, or JPEG file", "error");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("category", category);
      fd.append("employeeId", employeeId);

      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed", "error");
        return;
      }

      showToast("Document uploaded securely");
      setTitle("");
      setFile(null);

      const listRes = await fetch("/api/documents");
      if (listRes.ok) {
        const listData = await listRes.json();
        setDocs(listData.documents);
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#062654]">
          Document Vault
        </h1>
        <p className="text-sm text-[#3E587A] mt-0.5">
          Securely store and retrieve ID proofs, offer letters, and tax forms (PDF, PNG, JPEG up to 5MB).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Card */}
        <form
          onSubmit={handleUpload}
          className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-semibold text-[#062654]">Upload Document</h2>

          {isHR && (
            <div>
              <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
                Employee
              </label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Document Title *
            </label>
            <input
              required
              placeholder="e.g., Signed Offer Letter 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm bg-white"
            >
              <option value="ID_PROOF">ID Proof</option>
              <option value="OFFER_LETTER">Offer Letter</option>
              <option value="TAX_FORM">Tax Form</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#3E587A] mb-1">
              File *
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#3E587A] file:mr-3 file:rounded-md file:border-0 file:bg-[#DCE6F2] file:px-3 file:py-2 file:text-xs file:font-medium file:text-[#062654] hover:file:bg-[#D4E0EE]"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654] disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading..." : "Upload to Vault"}
          </button>
        </form>

        {/* Document List */}
        <div className="lg:col-span-2">
          {docs.length === 0 ? (
            <EmptyState
              icon={FolderLock}
              title="Vault is empty"
              description="Uploaded ID proofs, offer letters, and tax documents appear here with role-gated download access."
            />
          ) : (
            <div className="rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] divide-y divide-[#D4E0EE]">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between px-5 py-4 gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-md bg-[#DCE6F2] text-[#2265A2] flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#062654] truncate">
                        {doc.title}
                      </p>
                      <p className="text-xs text-[#3E587A] mt-0.5">
                        {doc.employee.firstName} {doc.employee.lastName} ({doc.employee.employeeCode}) ·{" "}
                        {doc.category.replace(/_/g, " ")} ·{" "}
                        <span className="font-mono-num">
                          {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                        </span>
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D4E0EE] px-3 py-1.5 text-xs font-medium text-[#062654] hover:bg-[#EAF0F7] shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
