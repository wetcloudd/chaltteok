"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { EffectChip } from "@/components/Chip";
import { concernTagSet } from "@/lib/concerns";
import { josa, reasonText } from "@/lib/format";
import { useProfile } from "@/lib/storage";
import { track } from "@/lib/analytics";
import type { EffectTag } from "@/lib/types";

interface MatchedLite {
  name: string;
  order: number;
  effectTags: EffectTag[];
  weight: number;
}

/** 내 피부고민과 맞는 성분을 강조해서 보여주는 영역 */
export function MyFit({ productId, matched }: { productId: string; matched: MatchedLite[] }) {
  const profile = useProfile();
  const params = useSearchParams();
  const tab = params.get("tab") ?? "direct";
  const rank = Number(params.get("rank") ?? 0) || null;

  useEffect(() => {
    track("product_detail_viewed", { product_id: productId, rank, tab });
  }, [productId, rank, tab]);

  if (!profile) return null;

  const focus = concernTagSet(profile.concerns);
  const fits = matched
    .filter((m) => m.weight >= 1 && m.effectTags.some((t) => focus.has(t)))
    .sort((a, b) => a.order - b.order)
    .slice(0, 5);

  return (
    <section className="mt-6 rounded-[12px] bg-brand-soft p-4">
      <h2 className="text-[15px] font-semibold text-brand-strong">내 고민과 맞는 성분</h2>
      {fits.length === 0 ? (
        <p className="mt-1 text-[13px] text-sub">선택한 고민({profile.concerns.join(", ")})과 직접 관련된 핵심 성분은 없어요.</p>
      ) : (
        <ul className="mt-2 space-y-2.5 text-[13px]">
          {fits.map((m) => (
            <li key={m.name}>
              <p>
                <b>{m.name}</b>
                <span className="text-sub">
                  {josa(m.name, "이", "가")} {reasonText(m.order)}
                </span>
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {m.effectTags
                  .filter((t) => focus.has(t))
                  .map((t) => (
                    <EffectChip key={t}>{t}</EffectChip>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
