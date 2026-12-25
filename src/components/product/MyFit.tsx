"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { IngredientInfo } from "@/components/IngredientInfo";
import { EffectBadge } from "@/components/Tags";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { concernTagSet } from "@/lib/concerns";
import { josa, reasonText } from "@/lib/format";
import { useProfile } from "@/lib/storage";
import { track } from "@/lib/analytics";
import type { EffectTag, IngredientDetail } from "@/lib/types";

interface MatchedLite {
  name: string;
  order: number;
  effectTags: EffectTag[];
  weight: number;
}

/** 내 피부고민과 맞는 성분을 강조해서 보여주는 영역 */
export function MyFit({
  productId,
  matched,
  details,
  total,
}: {
  productId: string;
  matched: MatchedLite[];
  total: number;
  details: Record<string, IngredientDetail>;
}) {
  const profile = useProfile();
  const params = useSearchParams();
  const tab = params.get("tab") ?? "direct";
  const rank = Number(params.get("rank") ?? 0) || null;

  useEffect(() => {
    track("product_detail_viewed", { product_id: productId, rank, tab });
  }, [productId, rank, tab]);

  // 프로필이 없으면(공유 링크로 바로 들어온 경우 등) 내 고민 대신 이 제품의 핵심 성분을 근거로 보여준다
  const focus = profile ? concernTagSet(profile.concerns) : null;
  const core = matched.filter((m) => m.weight >= 1 && m.effectTags.length > 0).sort((a, b) => a.order - b.order);
  const fits = (focus ? core.filter((m) => m.effectTags.some((t) => focus.has(t))) : core).slice(0, 5);
  // 내 고민과 맞는 성분이 없을 때는 핵심 성분 3개라도 근거로 보여준다
  const fallback = focus && fits.length === 0 ? core.slice(0, 3) : [];
  const rows = fits.length > 0 ? fits : fallback;

  return (
    <Card className="mt-6 gap-2 border-primary/40">
      <CardHeader>
        <CardTitle className="text-primary">{focus ? "내 고민과 맞는 성분" : "이 제품의 핵심 성분"}</CardTitle>
        <CardDescription>
          전성분 {total}개 중 몇 번째로 많이 들어 있는지 알려드려요. 성분을 누르면 효과와 사용 팁을 볼 수 있어요.
        </CardDescription>
      </CardHeader>
      {focus && fits.length === 0 && (
        <p className="text-[14px] text-label-alternative">
          선택한 고민({profile!.concerns.join(", ")})과 직접 관련된 핵심 성분은 없어요.
          {fallback.length > 0 && " 대신 이 제품의 핵심 성분이에요."}
        </p>
      )}
      {rows.length > 0 && (
        <ul className="divide-y divide-line-subtle text-[14px]">
          {rows.map((m, i) => (
            <li key={m.name} className="py-1">
              <IngredientInfo
                detail={details[m.name]}
                place="my_fit"
                defaultOpen={i === 0 && fits.length > 0}
                summary={
                  <div>
                    <p>
                      <b className="font-semibold">{m.name}</b>
                      <span className="text-label-alternative">
                        {josa(m.name, "이", "가")} {reasonText(m.order)}
                      </span>
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.effectTags
                        .filter((t) => !focus || focus.has(t))
                        .map((t) => (
                          <EffectBadge key={t} focus={!!focus}>
                            {t}
                          </EffectBadge>
                        ))}
                    </div>
                  </div>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
