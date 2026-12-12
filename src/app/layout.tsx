import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const metadata: Metadata = {
  title: "Vellum HR — People Operations & Workforce Ledger",
  description: "Centralized HR management, attendance, leave, and payroll platform.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F6F2] text-[#16191D] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
