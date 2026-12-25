"use client";

import Link from "next/link";
import { CaretRight, Check, Lightbulb } from "@/components/icons";
import { CautionInfo } from "@/components/IngredientInfo";
import { ProductImage } from "@/components/ProductImage";
import { ActiveBadge, CautionBadge, CategoryBadge, HighlightBadge } from "@/components/Tags";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { track } from "@/lib/analytics";
import type { Recommendation } from "@/lib/types";

/** 카드에 보여줄 포인트 성분 최대 개수 */
const CARD_ACTIVES = 3;

export function RecommendationCard({
  rec,
  rank,
  tab,
  cautionDetails,
}: {
  rec: Recommendation;
  rank: number;
  tab: string;
  cautionDetails: Partial<Record<string, string>>;
}) {
  const { product, point, reasons, cautions, fills } = rec;
  // 포인트 문장에 나온 성분은 태그에서도 먼저 보이게
  const actives = [...product.actives].sort((a, b) => Number(b.label === point?.ingredient) - Number(a.label === point?.ingredient));
  const href = `/products/${product.id}?tab=${tab}&rank=${rank}`;
  // 상세 페이지로 가는 길이 두 가지라(카드 윗부분, 전성분 분석 보기 버튼) 어디로 들어갔는지 남긴다
  const trackDetail = (source: "card" | "analysis_button") =>
    track("product_detail_clicked", { product_id: product.id, rank, tab, source });

  return (
    <li className="rounded-lg border border-border bg-card">
      <Link href={href} className="flex gap-4 p-4 pb-3" onClick={() => trackDetail("card")}>
        <div className="relative">
          <ProductImage src={product.imageUrl} brand={product.brand} category={product.category} imageKey={product.name} alt={product.name} size={88} />
          <span className="absolute left-1.5 top-1.5 rounded-[6px] bg-foreground px-1.5 text-[12px] font-bold leading-5 text-background">
            {rank}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-label-alternative">{product.brand}</p>
          <p className="mt-0.5 line-clamp-2 text-[16px] font-semibold leading-snug">{product.name}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <CategoryBadge category={product.category} />
            {product.highlights.map((h) => (
              <HighlightBadge key={h.label} highlight={h} />
            ))}
            {actives.slice(0, CARD_ACTIVES).map((a) => (
              <ActiveBadge key={a.label} active={a} />
            ))}
          </div>
          {fills.length > 0 && (
            <p className="mt-2 text-[13px] font-semibold leading-snug text-primary">
              {fills.map((t) => `#${t}`).join(" ")}
            </p>
          )}
        </div>
      </Link>

      {point && (
        <div className="mx-4 mb-3 rounded-lg bg-primary-soft px-3 py-2.5 text-[14px] leading-relaxed">
          <p className="mb-0.5 flex items-center gap-1 text-[13px] font-semibold text-primary">
            <Lightbulb className="size-4" />이 제품만의 포인트
          </p>
          <p className="text-label-neutral">{point.text}</p>
        </div>
      )}

      <Separator className="bg-line-subtle" />

      <div className="px-4 pt-3 text-[14px]">
        <p className="mb-1 text-[13px] text-label-assistive">찰떡 성분 · 나한테 좋은 이유</p>
        <ul>
          {reasons.map((r) => (
            <li key={r.ingredient} className="flex gap-2 py-1.5">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="leading-snug">
                <b className="font-semibold">{r.ingredient}</b>
                {r.why && <span className="mt-0.5 block text-[13px] text-label-alternative">{r.why}</span>}
              </p>
            </li>
          ))}
        </ul>

        {cautions.length > 0 && (
          <div className="mt-2">
            <div className="flex flex-wrap gap-1">
              {cautions.map((c) => (
                <CautionBadge key={c}>{c}</CautionBadge>
              ))}
            </div>
            <CautionInfo tags={cautions} texts={cautionDetails} />
          </div>
        )}
      </div>

      <div className="px-4 pb-4 pt-3">
        <Button variant="outline" className="w-full" asChild>
          <Link href={href} onClick={() => trackDetail("analysis_button")}>
            전성분 분석 보기
            <CaretRight />
          </Link>
        </Button>
      </div>
    </li>
  );
}
