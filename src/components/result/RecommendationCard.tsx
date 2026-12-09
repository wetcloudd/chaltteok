"use client";

import Link from "next/link";
import { BrandTile } from "@/components/BrandTile";
import { CautionChip, EffectChip, Tag } from "@/components/Chip";
import { CATEGORY_LABEL } from "@/lib/constants";
import { josa, reasonText } from "@/lib/format";
import type { Recommendation } from "@/lib/types";

export function RecommendationCard({ rec, rank, tab }: { rec: Recommendation; rank: number; tab: string }) {
  const { product, reasons, cautions, fills } = rec;
  return (
    <li>
      <Link
        href={`/products/${product.id}?tab=${tab}&rank=${rank}`}
        className="block rounded-[12px] border border-line p-4 transition-colors hover:border-ink"
      >
        <div className="flex gap-3">
          <BrandTile brand={product.brand} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-faint">
              {rank}위 · {product.brand}
            </p>
            <p className="mt-0.5 font-semibold leading-snug">{product.name}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Tag>{CATEGORY_LABEL[product.category]}</Tag>
              {fills.map((t) => (
                <EffectChip key={t}>{t} 채워줘요</EffectChip>
              ))}
            </div>
          </div>
        </div>

        <ul className="mt-3 space-y-1 border-t border-line pt-3 text-[13px]">
          {reasons.map((r) => (
            <li key={r.ingredient} className="flex gap-1.5">
              <span className="text-brand">✓</span>
              <span>
                <b className="font-semibold">{r.ingredient}</b>
                <span className="text-sub">
                  {josa(r.ingredient, "이", "가")} {reasonText(r.order)} · {r.tags.join(", ")}
                </span>
              </span>
            </li>
          ))}
        </ul>

        {cautions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cautions.map((c) => (
              <CautionChip key={c}>{c}</CautionChip>
            ))}
          </div>
        )}
      </Link>
    </li>
  );
}
