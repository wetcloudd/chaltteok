import { EffectLevel } from "@/components/EffectLevel";
import { EffectChip } from "@/components/Chip";
import { concernTagSet } from "@/lib/concerns";
import { EFFECT_TAGS } from "@/lib/types";
import type { Concern, ShelfAnalysis } from "@/lib/types";

export function ShelfSummary({ analysis, concerns }: { analysis: ShelfAnalysis; concerns: Concern[] }) {
  const focus = concernTagSet(concerns);
  const ordered = [...EFFECT_TAGS.filter((t) => focus.has(t)), ...EFFECT_TAGS.filter((t) => !focus.has(t))];

  return (
    <section className="mb-6 space-y-3">
      <div className="rounded-[12px] border border-line p-4">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">내 화장대 효과 프로필</h2>
          <span className="text-[12px] text-faint">제품 {analysis.productCount}개 기준</span>
        </div>
        <div className="divide-y divide-line/60">
          {ordered.map((t) => (
            <EffectLevel key={t} label={t} level={analysis.levels[t]} highlight={focus.has(t)} />
          ))}
        </div>
        <p className="mt-2 text-[12px] text-faint">분홍색은 내 고민과 관련된 효과예요.</p>
      </div>

      {analysis.missing.length > 0 && (
        <div className="rounded-[12px] bg-brand-soft p-4">
          <p className="text-[14px] font-semibold text-brand-strong">부족한 효과</p>
          <p className="mt-1 text-[13px] text-ink">
            내 고민에 필요한 <b>{analysis.missing.join(", ")}</b> 성분이 내 화장대에 부족해요. 아래 추천은 이 효과를 채워주는
            제품을 우선으로 골랐어요.
          </p>
        </div>
      )}

      {analysis.warnings.length > 0 && (
        <div className="rounded-[12px] bg-warn-soft p-4">
          <p className="text-[14px] font-semibold text-warn">함께 쓸 때 주의</p>
          <ul className="mt-1 space-y-1 text-[13px]">
            {analysis.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {analysis.overlaps.length > 0 && (
        <div className="rounded-[12px] border border-line p-4">
          <p className="text-[14px] font-semibold">겹치는 성분</p>
          <p className="mt-1 text-[12px] text-faint">같은 핵심 성분이 여러 제품에 들어 있어요.</p>
          <ul className="mt-3 space-y-2">
            {analysis.overlaps.map((o) => (
              <li key={o.ingredient} className="text-[13px]">
                <EffectChip>{o.ingredient}</EffectChip>
                <span className="ml-2 text-sub">{o.products.join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
