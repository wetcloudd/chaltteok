/** 효과 강도 0~3을 점 3개로 표시 */
export function EffectLevel({ label, level, highlight = false }: { label: string; level: number; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={`text-[14px] ${highlight ? "font-semibold text-ink" : "text-sub"}`}>{label}</span>
      <span className="flex gap-1" aria-label={`${label} ${level}단계`}>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${i <= level ? (highlight ? "bg-brand" : "bg-ink") : "bg-line"}`}
          />
        ))}
      </span>
    </div>
  );
}
