"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setDevResetUrl(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || "Check your inbox for reset instructions.");
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#EAF0F7] px-4">
      <div className="w-full max-w-[400px] rounded-[10px] border border-[#D4E0EE] bg-[#FFFFFF] p-7 shadow-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3E587A] hover:text-[#062654] mb-5"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
        </Link>
        <h1 className="text-xl font-semibold text-[#062654]">Reset your password</h1>
        <p className="text-sm text-[#3E587A] mt-1">
          Enter your work email and we will send a password recovery link.
        </p>

        {message && (
          <div className="mt-4 rounded-md border border-[#7FADE0] bg-[#EAF0F7] p-3 text-xs text-[#2265A2] space-y-2">
            <p>{message}</p>
            {devResetUrl && (
              <p className="break-all">
                Dev preview link:{" "}
                <Link href={devResetUrl} className="underline font-semibold">
                  Open Reset Link
                </Link>
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#3E587A] mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@vellumhr.local"
              className="w-full h-10 rounded-md border border-[#D4E0EE] px-3 text-sm focus:border-[#2265A2] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-md bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654] disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Mail className="h-4 w-4" />
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      </div>
    </div>
  );
}
