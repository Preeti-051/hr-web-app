"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, Lock, Sparkles } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

const DEMO_ACCOUNTS = [
  { label: "Super Admin / HR", email: "hr@vellumhr.local", password: "Password123!" },
  { label: "Dept Manager", email: "manager@vellumhr.local", password: "Password123!" },
  { label: "Employee", email: "alex@vellumhr.local", password: "Password123!" },
];

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      showToast(`Welcome back, ${data.user.name}`);
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#EAF0F7]">
      {/* Left Studio Plaster & Sage Brand Panel */}
      <div
        className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden text-[#062654]"
        style={{
          background:
            "linear-gradient(145deg, #7FADE0 0%, #7FADE0 52%, #2265A2 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full opacity-35"
          style={{ background: "radial-gradient(circle, #EAF0F7, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 rounded-full opacity-30"
          style={{ background: "radial-gradient(circle, #7FADE0, transparent 70%)" }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#2265A2] text-white flex items-center justify-center font-bold text-lg shadow-sm">
            V
          </div>
          <span className="text-xl font-semibold tracking-tight text-[#062654]">
            Vellum HR
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF0F7]/80 backdrop-blur-sm px-3.5 py-1 text-xs font-semibold text-[#2265A2]">
            <Sparkles className="h-3.5 w-3.5 text-[#7FADE0]" />
            Workforce Ledger & People Studio
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-[#062654]">
            Calm, tactile clarity for every stage of the employee lifecycle.
          </h1>
          <p className="text-sm text-[#3F352E] leading-relaxed">
            Centralized people records, interactive shift rosters, leave workflows, encrypted
            document vaults, and automated monthly payslips.
          </p>

          {/* Palette Swatch Bar */}
          <div className="flex items-center gap-2 pt-2">
            {["#7FADE0", "#7FADE0", "#2265A2", "#D9D9DA", "#7FADE0"].map((hex) => (
              <span
                key={hex}
                className="h-3 w-8 rounded-full border border-white/40 shadow-xs"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs font-medium text-[#062654]/80">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2265A2]" /> Role-Based Access Control
          </span>
          <span className="flex items-center gap-1.5">
            <Lock className="h-4 w-4 text-[#2265A2]" /> AES-256 PII Encryption
          </span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px]">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="h-8 w-8 rounded-xl bg-[#2265A2] text-white flex items-center justify-center font-bold">
              V
            </div>
            <span className="text-lg font-semibold text-[#062654]">Vellum HR</span>
          </div>

          <div className="vellum-card p-7 shadow-sm">
            <h2 className="text-2xl font-semibold text-[#062654] tracking-tight">Sign in</h2>
            <p className="text-sm text-[#3E587A] mt-1">
              Enter your work credentials to access your workspace.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-[#F2C6C3] bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium text-[#A62626]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                  className="w-full h-10 rounded-xl border border-[#D4E0EE] bg-[#FFFFFF] px-3.5 text-sm text-[#062654] placeholder:text-[#768CA8] focus:border-[#2265A2] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#3E587A]">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-[#2265A2] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 rounded-xl border border-[#D4E0EE] bg-[#FFFFFF] px-3.5 text-sm text-[#062654] placeholder:text-[#768CA8] focus:border-[#2265A2] focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-xl bg-[#2265A2] text-white text-sm font-medium hover:bg-[#062654] active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
              >
                {loading ? "Signing in..." : "Sign in to Workspace"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>

          <div className="mt-5 rounded-2xl border border-[#D4E0EE] bg-[#DCE6F2]/80 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3E587A] mb-2">
              Quick Fill Demo Accounts
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                  }}
                  className="rounded-lg border border-[#D4E0EE] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#062654] hover:border-[#2265A2] hover:bg-[#EAF0F7] transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
