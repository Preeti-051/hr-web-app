import React from "react";

const TONE_MAP: Record<string, string> = {
  ACTIVE: "bg-[#E6F4EE] text-[#156947] border-[#C5E6D7]",
  APPROVED: "bg-[#E6F4EE] text-[#156947] border-[#C5E6D7]",
  PRESENT: "bg-[#E6F4EE] text-[#156947] border-[#C5E6D7]",
  FINALIZED: "bg-[#EAF0F7] text-[#2265A2] border-[#7FADE0]/50",
  REGULARIZED: "bg-[#EAF0F7] text-[#2265A2] border-[#7FADE0]/50",

  PROBATION: "bg-[#FEF3E2] text-[#9A5512] border-[#F6DFB8]",
  PENDING: "bg-[#FEF3E2] text-[#9A5512] border-[#F6DFB8]",
  ON_LEAVE: "bg-[#FEF3E2] text-[#9A5512] border-[#F6DFB8]",
  HALF_DAY: "bg-[#FEF3E2] text-[#9A5512] border-[#F6DFB8]",
  DRAFT: "bg-[#FEF3E2] text-[#9A5512] border-[#F6DFB8]",

  TERMINATED: "bg-[#FCECEB] text-[#A62626] border-[#F2C6C3]",
  REJECTED: "bg-[#FCECEB] text-[#A62626] border-[#F2C6C3]",
  ABSENT: "bg-[#FCECEB] text-[#A62626] border-[#F2C6C3]",
  CANCELLED: "bg-[#EAF0F7] text-[#3E587A] border-[#D4E0EE]",
};

export function StatusPill({ status }: { status: string }) {
  const key = status.toUpperCase();
  const classes = TONE_MAP[key] || "bg-[#EAF0F7] text-[#3E587A] border-[#D4E0EE]";
  const label = key.replace(/_/g, " ");

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${classes}`}
    >
      {label}
    </span>
  );
}
