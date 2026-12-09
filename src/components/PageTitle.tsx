import type { ReactNode } from "react";

export function PageTitle({ eyebrow, title, description }: { eyebrow?: string; title: ReactNode; description?: ReactNode }) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="mb-2 text-[13px] font-semibold text-brand">{eyebrow}</p>}
      <h1 className="text-[24px] font-bold leading-snug tracking-tight">{title}</h1>
      {description && <p className="mt-2 text-[15px] text-sub">{description}</p>}
    </div>
  );
}
