"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BottomBar, Button } from "@/components/Button";
import { CautionChip, EffectChip, SelectChip } from "@/components/Chip";
import { PageTitle } from "@/components/PageTitle";
import { CATEGORY_LABEL, CUSTOM_CATEGORIES } from "@/lib/constants";
import { addToShelf, getShelf } from "@/lib/storage";
import { setUserProps, track } from "@/lib/analytics";
import type { CautionTag, Category, EffectTag, ProductIngredient } from "@/lib/types";

interface AnalyzeResponse {
  ingredients: ProductIngredient[];
  matched: Array<ProductIngredient & { effect_tags: EffectTag[]; caution_tags: CautionTag[] }>;
  effectTags: EffectTag[];
  cautionTags: CautionTag[];
  functional: string[];
  unmatchedCount: number;
  notes: string[];
}

const MIN_INGREDIENTS = 3;

export function CustomProductForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [name, setName] = useState(params.get("name") ?? "");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [raw, setRaw] = useState("");
  const [analysis, setAnalysis] = useState<{ raw: string; data: AnalyzeResponse } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const trimmedRaw = raw.trim();

  // 붙여넣으면 0.5초 뒤 서버에서 분석 (원문은 저장하지 않음)
  useEffect(() => {
    if (!trimmedRaw) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw: trimmedRaw }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "분석에 실패했어요.");
          return;
        }
        setError(null);
        setAnalysis({ raw: trimmedRaw, data });
      } catch {
        if (!controller.signal.aborted) setError("분석에 실패했어요. 잠시 후 다시 시도해 주세요.");
      }
    }, 500);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [trimmedRaw]);

  const current = analysis && analysis.raw === trimmedRaw ? analysis.data : null;
  const analyzing = trimmedRaw.length > 0 && !current && !error;
  const canSave =
    name.trim().length > 0 && category !== null && current !== null && current.ingredients.length >= MIN_INGREDIENTS;

  const save = () => {
    if (!canSave || !current || !category) return;
    const id = `custom-${Date.now().toString(36)}`;
    addToShelf({
      type: "custom",
      id,
      brand: brand.trim(),
      name: name.trim(),
      category,
      ingredientsRaw: trimmedRaw,
      ingredients: current.ingredients,
      addedAt: new Date().toISOString(),
    });
    track("custom_product_added", {
      category,
      ingredient_count: current.ingredients.length,
      matched_count: current.matched.length,
    });
    const shelf = getShelf();
    setUserProps({
      owned_product_count: shelf.length,
      custom_product_count: shelf.filter((s) => s.type === "custom").length,
    });
    router.push("/shelf");
  };

  return (
    <>
      <PageTitle
        title="화장품 직접 입력"
        description="검색에 없는 제품도 전성분만 있으면 내 화장대에 담을 수 있어요. 입력한 내용은 이 기기에만 저장돼요."
      />

      <div className="space-y-6">
        <Field label="제품명" required>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 마이 수분 크림"
            maxLength={60}
            className="h-12 w-full rounded-[12px] border border-line px-4 outline-none placeholder:text-faint focus:border-ink"
          />
        </Field>

        <Field label="브랜드">
          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="선택 입력"
            maxLength={30}
            className="h-12 w-full rounded-[12px] border border-line px-4 outline-none placeholder:text-faint focus:border-ink"
          />
        </Field>

        <Field label="카테고리" required>
          <div className="flex flex-wrap gap-2">
            {CUSTOM_CATEGORIES.map((c) => (
              <SelectChip key={c} selected={category === c} onClick={() => setCategory(c)}>
                {CATEGORY_LABEL[c]}
              </SelectChip>
            ))}
          </div>
        </Field>

        <Field
          label="전성분"
          required
          hint="제품 뒷면이나 상세페이지의 전성분을 그대로 붙여넣어 주세요. 쉼표·줄바꿈 구분 모두 괜찮아요."
        >
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={7}
            placeholder="정제수, 글리세린, 나이아신아마이드, 1,2-헥산다이올, ..."
            className="w-full resize-y rounded-[12px] border border-line px-4 py-3 text-[14px] leading-relaxed outline-none placeholder:text-faint focus:border-ink"
          />
        </Field>

        {trimmedRaw && (
          <section aria-live="polite" className="rounded-[12px] bg-soft p-4">
            <h2 className="text-[14px] font-semibold">분석 미리보기</h2>
            {error ? (
              <p className="mt-2 text-[13px] text-warn">{error}</p>
            ) : analyzing || !current ? (
              <p className="mt-2 text-[13px] text-sub">성분을 읽는 중이에요…</p>
            ) : (
              <Preview data={current} />
            )}
          </section>
        )}
      </div>

      <BottomBar>
        <Button onClick={save} disabled={!canSave}>
          내 화장대에 담기
        </Button>
      </BottomBar>
    </>
  );
}

function Preview({ data }: { data: AnalyzeResponse }) {
  if (data.ingredients.length < MIN_INGREDIENTS) {
    return <p className="mt-2 text-[13px] text-sub">성분을 {MIN_INGREDIENTS}개 이상 인식해야 담을 수 있어요.</p>;
  }
  return (
    <div className="mt-2 space-y-3 text-[13px]">
      <p className="text-sub">
        성분 <b className="text-ink">{data.ingredients.length}개</b>를 인식했고, 그중{" "}
        <b className="text-ink">{data.matched.length}개</b>가 찰떡 성분 사전에 있어요.
      </p>
      {data.effectTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {data.effectTags.map((t) => (
            <EffectChip key={t}>{t}</EffectChip>
          ))}
        </div>
      )}
      {data.cautionTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {data.cautionTags.map((t) => (
            <CautionChip key={t}>{t}</CautionChip>
          ))}
        </div>
      )}
      {data.notes.length > 0 && (
        <ul className="space-y-0.5 text-faint">
          {data.notes.map((n) => (
            <li key={n}>· {n}</li>
          ))}
        </ul>
      )}
      <details className="text-sub">
        <summary className="cursor-pointer select-none">인식한 성분 보기</summary>
        <p className="mt-2 leading-relaxed">{data.ingredients.map((i) => i.name).join(", ")}</p>
      </details>
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2 text-[14px] font-semibold">
        {label}
        {required && <span className="ml-0.5 text-brand">*</span>}
      </p>
      {hint && <p className="-mt-1 mb-2 text-[12px] text-faint">{hint}</p>}
      {children}
    </div>
  );
}
