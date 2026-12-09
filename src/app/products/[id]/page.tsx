import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandTile } from "@/components/BrandTile";
import { CautionChip, EffectChip, Tag } from "@/components/Chip";
import { Disclaimer } from "@/components/Disclaimer";
import { OliveYoungButton } from "@/components/product/OliveYoungButton";
import { MyFit } from "@/components/product/MyFit";
import { analyzeIngredients } from "@/lib/analyze";
import { CATEGORY_LABEL } from "@/lib/constants";
import { getProduct, products } from "@/lib/data";

/** 모든 제품 상세를 빌드 때 미리 만들어 둔다 */
export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = getProduct(id);
  return { title: product ? `${product.name} 성분 분석 · 찰떡` : "제품 · 찰떡" };
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();

  const analysis = analyzeIngredients(product.ingredients);
  const tagged = new Map(analysis.matched.map((m) => [m.order, m.entry]));

  return (
    <>
      <div className="flex gap-4">
        <BrandTile brand={product.brand} size={56} />
        <div className="min-w-0">
          <p className="text-[13px] text-sub">{product.brand}</p>
          <h1 className="mt-0.5 text-[20px] font-bold leading-snug tracking-tight">{product.name}</h1>
          <div className="mt-2">
            <Tag>{CATEGORY_LABEL[product.category]}</Tag>
          </div>
        </div>
      </div>

      {product.ingredients.length === 0 ? (
        <p className="mt-8 rounded-[12px] bg-soft p-4 text-[14px] text-sub">아직 성분 정보가 준비되지 않은 제품이에요.</p>
      ) : (
        <>
          <Suspense fallback={null}>
            <MyFit
              productId={product.id}
              matched={analysis.matched.map((m) => ({
                name: m.entry.name,
                order: m.order,
                effectTags: m.entry.effect_tags,
                weight: m.entry.weight,
              }))}
            />
          </Suspense>

          <section className="mt-6">
            <h2 className="mb-3 text-[15px] font-semibold">이 제품의 효과</h2>
            <div className="flex flex-wrap gap-1.5">
              {analysis.effectTags.map((t) => (
                <EffectChip key={t}>{t}</EffectChip>
              ))}
            </div>
            {analysis.cautionTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {analysis.cautionTags.map((t) => (
                  <CautionChip key={t}>{t}</CautionChip>
                ))}
              </div>
            )}
            {analysis.functional.length > 0 && (
              <p className="mt-3 text-[12px] leading-relaxed text-faint">
                식약처 기능성 고시 원료 포함: {analysis.functional.join(", ")}. 제품이 기능성 화장품으로 심사·보고됐는지는
                제품 표시를 확인해 주세요.
              </p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="mb-1 text-[15px] font-semibold">전성분 {product.ingredients.length}개</h2>
            <p className="mb-3 text-[12px] text-faint">함량이 많은 순서로 적혀 있어요. 1% 이하 성분은 순서가 섞일 수 있어요.</p>
            <ol className="divide-y divide-line rounded-[12px] border border-line">
              {product.ingredients.map((ing) => {
                const entry = tagged.get(ing.order);
                return (
                  <li key={ing.order} className="flex gap-3 px-4 py-2.5 text-[14px]">
                    <span className="w-6 shrink-0 text-right text-[12px] leading-6 text-faint">{ing.order}</span>
                    <div className="min-w-0 flex-1">
                      <p className={entry && entry.effect_tags.length > 0 && entry.weight >= 1 ? "font-semibold" : ""}>
                        {ing.name}
                      </p>
                      {entry && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {entry.effect_tags.map((t) => (
                            <EffectChip key={t}>{t}</EffectChip>
                          ))}
                          {entry.caution_tags.map((t) => (
                            <CautionChip key={t}>{t}</CautionChip>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}

      <Disclaimer />
      <Suspense fallback={null}>
        <OliveYoungButton productId={product.id} url={product.oliveyoung_url} />
      </Suspense>
    </>
  );
}
