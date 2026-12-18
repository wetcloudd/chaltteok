import type { ReactNode } from "react";
import { Drop } from "@/components/icons";

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-muted px-5 py-9 text-center">
      <Drop className="size-8 text-label-assistive" />
      <p className="mt-3 text-[14px] text-label-alternative">{message}</p>
      {action && <div className="mt-4 w-full max-w-[220px]">{action}</div>}
    </div>
  );
}
