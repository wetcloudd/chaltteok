import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Flask } from "@/components/icons";
import { Disclaimer } from "@/components/Disclaimer";
import { CautionInfo, IngredientInfo } from "@/components/IngredientInfo";
import { ProductImage } from "@/components/ProductImage";
import { CautionBadge, CategoryBadge, EffectBadge, HighlightBadge } from "@/components/Tags";
import { MyFit } from "@/components/product/MyFit";
import { OliveYoungButton } from "@/components/product/OliveYoungButton";
import { analyzeIngredients } from "@/lib/analyze";
import { getProduct, products, toSummary } from "@/lib/data";
import { getCautionDetail, getIngredientDetails } from "@/lib/details";
import { cn } from "@/lib/utils";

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

  const summary = toSummary(product);
  const analysis = analyzeIngredients(product.ingredients);
  const tagged = new Map(analysis.matched.map((m) => [m.order, m.entry]));
  const details = getIngredientDetails(
    analysis.matched.filter((m) => m.entry.weight >= 1 && m.entry.effect_tags.length > 0).map((m) => m.entry.name),
  );
  const cautionTexts = Object.fromEntries(analysis.cautionTags.map((t) => [t, getCautionDetail(t) ?? ""]));

  return (
    <>
      <div className="-mx-5 -mt-6 mb-6 flex justify-center bg-muted py-8">
        <ProductImage src={summary.imageUrl} brand={product.brand} category={product.category} imageKey={product.name} alt={product.name} size={160} className="bg-background" />
      </div>

      <p className="text-[14px] text-label-alternative">{product.brand}</p>
      <h1 className="mt-1 text-[22px] font-bold leading-snug">{product.name}</h1>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <CategoryBadge category={product.category} />
        {summary.highlights.map((h) => (
          <HighlightBadge key={h.label} highlight={h} />
        ))}
      </div>

      {summary.highlights.length > 0 && (
        <div className="mt-4 space-y-2 rounded-lg bg-primary-soft p-4">
          {summary.highlights.map((h) => (
            <p key={h.label} className="flex gap-2 text-[14px] text-label-neutral">
              <Flask className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                <b className="font-semibold text-primary">{h.text} 고함량</b> · {h.description}
                <span className="text-label-assistive"> ({h.source === "label" ? "전성분 표기 기준" : "제품명 표기 기준"})</span>
              </span>
            </p>
          ))}
        </div>
      )}

      {product.ingredients.length === 0 ? (
        <p className="mt-8 rounded-lg bg-muted p-4 text-[14px] text-label-alternative">아직 성분 정보가 준비되지 않은 제품이에요.</p>
      ) : (
        <>
          <Suspense fallback={null}>
            <MyFit
              productId={product.id}
              details={details}
              matched={analysis.matched.map((m) => ({
                name: m.entry.name,
                order: m.order,
                effectTags: m.entry.effect_tags,
                weight: m.entry.weight,
              }))}
            />
          </Suspense>

          <section className="mt-8">
            <h2 className="mb-3 text-[17px] font-bold">이 제품의 효과</h2>
            <div className="flex flex-wrap gap-1.5">
              {analysis.effectTags.map((t) => (
                <EffectBadge key={t}>{t}</EffectBadge>
              ))}
            </div>
            {analysis.cautionTags.length > 0 && (
              <>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {analysis.cautionTags.map((t) => (
                    <CautionBadge key={t}>{t}</CautionBadge>
                  ))}
                </div>
                <CautionInfo tags={analysis.cautionTags} texts={cautionTexts} />
              </>
            )}
            {analysis.functional.length > 0 && (
              <p className="mt-3 text-[13px] leading-relaxed text-label-assistive">
                식약처 기능성 고시 원료 포함: {analysis.functional.join(", ")}. 제품이 기능성 화장품으로 심사·보고됐는지는
                제품 표시를 확인해 주세요.
              </p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="text-[17px] font-bold">전성분 {product.ingredients.length}개</h2>
            <p className="mb-3 mt-1 text-[13px] text-label-assistive">
              함량이 많은 순서로 적혀 있어요. 1% 이하 성분은 순서가 섞일 수 있어요. 굵은 성분을 누르면 설명을 볼 수 있어요.
            </p>
            <ol className="divide-y divide-line-subtle rounded-lg border border-border">
              {product.ingredients.map((ing) => {
                const entry = tagged.get(ing.order);
                const isCore = !!entry && entry.effect_tags.length > 0 && entry.weight >= 1;
                const row = (
                  <div>
                    <p className={cn("text-[15px]", isCore ? "font-semibold" : "text-label-neutral")}>{ing.name}</p>
                    {entry && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {entry.effect_tags.map((t) => (
                          <EffectBadge key={t}>{t}</EffectBadge>
                        ))}
                        {entry.caution_tags.map((t) => (
                          <CautionBadge key={t}>{t}</CautionBadge>
                        ))}
                      </div>
                    )}
                  </div>
                );
                return (
                  <li key={ing.order} className="flex gap-3 px-4 py-2">
                    <span className="w-6 shrink-0 pt-2 text-right text-[12px] text-label-assistive">{ing.order}</span>
                    <div className="min-w-0 flex-1">
                      {isCore ? (
                        <IngredientInfo detail={details[entry.name]} summary={row} place="ingredient_list" />
                      ) : (
                        <div className="py-1.5">{row}</div>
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
