import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="mb-1.5 text-[14px] font-semibold text-primary">{eyebrow}</p>}
        <h1 className="text-[24px] font-bold leading-[1.35]">{title}</h1>
        {description && <p className="mt-2 text-[15px] text-label-alternative">{description}</p>}
      </div>
      {action}
    </div>
  );
}
