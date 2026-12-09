import type { ComponentProps, ReactNode } from "react";

/** 선택 가능한 칩 (피부타입·고민·필터) */
export function SelectChip({
  selected,
  className = "",
  ...props
}: ComponentProps<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`rounded-full border px-4 py-2 text-[14px] transition-colors ${
        selected ? "border-brand bg-brand-soft font-semibold text-brand-strong" : "border-line bg-white text-ink hover:bg-soft"
      } ${className}`}
      {...props}
    />
  );
}

/** 효과 성분 칩 (포인트 컬러) */
export function EffectChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-medium text-brand-strong">
      {children}
    </span>
  );
}

/** 주의 성분 칩 (회색 + 주의 라벨) */
export function CautionChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-0.5 text-[12px] text-sub">
      <span className="font-semibold text-warn">주의</span>
      {children}
    </span>
  );
}

/** 중립 라벨 */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-line px-1.5 py-0.5 text-[11px] text-sub">
      {children}
    </span>
  );
}
