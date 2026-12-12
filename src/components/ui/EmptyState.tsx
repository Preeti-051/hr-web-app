import React from "react";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#7FADE0] bg-[#FFFFFF] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#DCE6F2] text-[#2265A2] mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#062654]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#3E587A]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
