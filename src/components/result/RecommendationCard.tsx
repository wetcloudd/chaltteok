"use client";

import Link from "next/link";
import { CaretRight, Check } from "@/components/icons";
import { CautionInfo, IngredientInfo } from "@/components/IngredientInfo";
import { ProductImage } from "@/components/ProductImage";
import { CautionBadge, CategoryBadge, HighlightBadge } from "@/components/Tags";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { josa, reasonText } from "@/lib/format";
import type { IngredientDetail, Recommendation } from "@/lib/types";

export function RecommendationCard({
  rec,
  rank,
  tab,
  details,
  cautionDetails,
}: {
  rec: Recommendation;
  rank: number;
  tab: string;
  details: Record<string, IngredientDetail>;
  cautionDetails: Partial<Record<string, string>>;
}) {
  const { product, reasons, cautions, fills } = rec;
  const href = `/products/${product.id}?tab=${tab}&rank=${rank}`;

  return (
    <li className="rounded-lg border border-border bg-card">
      <Link href={href} className="flex gap-4 p-4 pb-3">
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
            {fills.map((t) => (
              <Badge key={t} variant="default">
                {t} 채워줘요
              </Badge>
            ))}
          </div>
        </div>
      </Link>

      <Separator className="bg-line-subtle" />

      <div className="px-4 pt-3 text-[14px]">
        <p className="mb-1 text-[13px] text-label-assistive">찰떡 이유 · 성분을 누르면 자세히 볼 수 있어요</p>
        <ul>
          {reasons.map((r) => (
            <li key={r.ingredient}>
              <IngredientInfo
                detail={details[r.ingredient]}
                place="card"
                summary={
                  <span className="flex gap-1.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>
                      <b className="font-semibold">{r.ingredient}</b>
                      <span className="text-label-alternative">
                        {josa(r.ingredient, "이", "가")} {reasonText(r.order)} · {r.tags.join(", ")}
                      </span>
                    </span>
                  </span>
                }
              />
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

      <Link
        href={href}
        className="mt-2 flex items-center justify-end gap-0.5 px-4 pb-4 text-[14px] font-medium text-label-alternative hover:text-foreground"
      >
        전성분 분석 보기
        <CaretRight className="size-4" />
      </Link>
    </li>
  );
}
