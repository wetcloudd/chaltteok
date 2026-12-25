import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** 효과 강도 0~3을 막대 3칸으로 표시. 내 고민 관련 효과만 포인트 색, 나머지는 연한 회색 */
export function EffectLevel({
  label,
  level,
  highlight = false,
  lacking = false,
}: {
  label: string;
  level: number;
  highlight?: boolean;
  /** 내 고민에 필요한데 부족한 효과 (추천 로직의 missing 과 같은 목록) */
  lacking?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="flex items-center gap-1.5">
        <span className={cn("text-[15px]", highlight ? "font-semibold text-foreground" : "text-label-alternative")}>{label}</span>
        {lacking && <Badge variant="warning">부족</Badge>}
      </span>
      <span className="flex gap-1" aria-label={`${label} ${level}단계${lacking ? ", 부족한 효과" : ""}`}>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-6 rounded-full",
              i <= level ? (highlight ? "bg-primary" : "bg-label-assistive") : "bg-secondary",
            )}
          />
        ))}
      </span>
    </div>
  );
}
