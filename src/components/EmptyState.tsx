import type { ReactNode } from "react";

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="rounded-[12px] border border-dashed border-line px-5 py-8 text-center">
      <p className="text-[14px] text-sub">{message}</p>
      {action && <div className="mx-auto mt-4 max-w-[220px]">{action}</div>}
    </div>
  );
}
