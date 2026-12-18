import { cn } from "@/lib/utils";

/** 효과 강도 0~3을 막대 3칸으로 표시. 내 고민 관련 효과만 포인트 색 */
export function EffectLevel({ label, level, highlight = false }: { label: string; level: number; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className={cn("text-[15px]", highlight ? "font-semibold text-foreground" : "text-label-alternative")}>{label}</span>
      <span className="flex gap-1" aria-label={`${label} ${level}단계`}>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-6 rounded-full",
              i <= level ? (highlight ? "bg-primary" : "bg-label-alternative") : "bg-secondary",
            )}
          />
        ))}
      </span>
    </div>
  );
}
