"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password");
        return;
      }
      showToast("Password updated. Please sign in.");
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[400px] rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-7 shadow-sm">
      <h1 className="text-xl font-semibold text-[#062654]">Choose a new password</h1>
      <p className="text-sm text-[#3E587A] mt-1">
        Minimum 8 characters. Your reset link expires after 1 hour.
      </p>

      {error && (
        <div className="mt-4 rounded-md border border-[#F2C6C3] bg-[#FCECEB] px-3 py-2 text-xs text-[#A62626]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#3E587A] mb-1.5">
            New Password
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm focus:border-[#2265A2] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#3E587A] mb-1.5">
            Confirm Password
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm focus:border-[#2265A2] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <KeyRound className="h-4 w-4" />
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>

      <div className="mt-4 text-center">
        <Link href="/login" className="text-xs font-medium text-[#2265A2] hover:underline">
          Back to Sign in
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#EAF0F7] px-4">
      <Suspense fallback={<div className="text-sm text-[#3E587A]">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
