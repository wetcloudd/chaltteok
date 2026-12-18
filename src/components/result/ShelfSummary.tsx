import { ChartBar, Stack, WarningCircle } from "@/components/icons";
import { EffectLevel } from "@/components/EffectLevel";
import { EffectBadge } from "@/components/Tags";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { concernTagSet } from "@/lib/concerns";
import { EFFECT_TAGS } from "@/lib/types";
import type { Concern, ShelfAnalysis } from "@/lib/types";

export function ShelfSummary({ analysis, concerns }: { analysis: ShelfAnalysis; concerns: Concern[] }) {
  const focus = concernTagSet(concerns);
  const ordered = [...EFFECT_TAGS.filter((t) => focus.has(t)), ...EFFECT_TAGS.filter((t) => !focus.has(t))];

  return (
    <section className="space-y-3">
      <Card className="gap-2">
        <CardHeader className="flex-row items-baseline justify-between">
          <CardTitle className="flex items-center gap-1.5">
            <ChartBar className="size-5" />
            효과 프로필
          </CardTitle>
          <CardDescription>제품 {analysis.productCount}개 기준</CardDescription>
        </CardHeader>
        <div className="divide-y divide-line-subtle">
          {ordered.map((t) => (
            <EffectLevel key={t} label={t} level={analysis.levels[t]} highlight={focus.has(t)} />
          ))}
        </div>
        <p className="text-[13px] text-label-assistive">파란색은 내 고민과 관련된 효과예요.</p>
      </Card>

      {analysis.missing.length > 0 && (
        <div className="rounded-lg bg-primary-soft p-4">
          <p className="text-[15px] font-bold text-primary">부족한 효과</p>
          <p className="mt-1 text-[14px] text-label-neutral">
            내 고민에 필요한 <b className="text-foreground">{analysis.missing.join(", ")}</b> 성분이 부족해요. 아래 추천은 이
            효과를 채워주는 제품을 우선으로 골랐어요.
          </p>
        </div>
      )}

      {analysis.warnings.length > 0 && (
        <div className="rounded-lg border border-border p-4">
          <p className="flex items-center gap-1.5 text-[15px] font-bold">
            <WarningCircle className="size-5" />
            함께 쓸 때 주의
          </p>
          <ul className="mt-1.5 space-y-1.5 text-[14px] text-label-neutral">
            {analysis.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {analysis.overlaps.length > 0 && (
        <div className="rounded-lg border border-border p-4">
          <p className="flex items-center gap-1.5 text-[15px] font-bold">
            <Stack className="size-5" />
            겹치는 성분
          </p>
          <p className="mt-0.5 text-[13px] text-label-assistive">같은 핵심 성분이 여러 제품에 들어 있어요.</p>
          <ul className="mt-3 space-y-2.5">
            {analysis.overlaps.map((o) => (
              <li key={o.ingredient} className="text-[14px]">
                <EffectBadge>{o.ingredient}</EffectBadge>
                <p className="mt-1 text-label-alternative">{o.products.join(", ")}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
