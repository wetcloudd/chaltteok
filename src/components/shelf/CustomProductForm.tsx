"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, CheckCircle, CloudArrowUp, Info } from "@/components/icons";
import { BottomBar } from "@/components/BottomBar";
import { PageHeader } from "@/components/PageHeader";
import { CautionBadge, EffectBadge, HighlightBadge } from "@/components/Tags";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { CATEGORY_LABEL, CUSTOM_CATEGORIES } from "@/lib/constants";
import { findHighlights } from "@/lib/concentration";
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
  const [share, setShare] = useState(true);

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
  const canSave =
    name.trim().length > 0 && category !== null && current !== null && current.ingredients.length >= MIN_INGREDIENTS;

  const save = () => {
    if (!canSave || !current || !category) return;
    addToShelf({
      type: "custom",
      id: `custom-${Date.now().toString(36)}`,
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
      shared: share,
    });
    if (share) {
      // 운영자 DB(구글 시트)로 보내기. 화면 이동과 상관없이 끝까지 전송되도록 keepalive
      fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), brand: brand.trim(), category, ingredientsRaw: trimmedRaw }),
        keepalive: true,
      })
        .then((res) => res.json())
        .then((data: { stored?: boolean }) => track("product_submitted", { category, stored: data.stored === true }))
        .catch(() => track("product_submitted", { category, stored: false }));
    }
    const shelf = getShelf();
    setUserProps({
      owned_product_count: shelf.length,
      custom_product_count: shelf.filter((s) => s.type === "custom").length,
    });
    router.push("/shelf");
  };

  return (
    <>
      <PageHeader
        title="화장품 직접 입력"
        description="검색에 없는 제품도 전성분만 있으면 담을 수 있어요. 내 화장대 정보는 이 기기에 저장돼요."
      />

      <div className="space-y-7">
        <Field id="custom-name" label="제품명" required>
          <Input
            id="custom-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 마이 수분 크림"
            maxLength={60}
          />
        </Field>

        <Field id="custom-brand" label="브랜드">
          <Input
            id="custom-brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="선택 입력"
            maxLength={30}
          />
        </Field>

        <Field label="카테고리" required>
          <div className="flex flex-wrap gap-2" aria-label="카테고리">
            {CUSTOM_CATEGORIES.map((c) => (
              <Toggle key={c} pressed={category === c} onPressedChange={() => setCategory(c)}>
                {category === c && <Check />}
                {CATEGORY_LABEL[c]}
              </Toggle>
            ))}
          </div>
        </Field>

        <Field
          id="custom-raw"
          label="전성분"
          required
          hint="제품 뒷면이나 상세페이지의 전성분을 그대로 붙여넣어 주세요. 쉼표·줄바꿈 구분 모두 괜찮아요."
        >
          <Textarea
            id="custom-raw"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={7}
            placeholder="정제수, 글리세린, 나이아신아마이드(5%), 1,2-헥산다이올, ..."
          />
        </Field>

        {trimmedRaw && (
          <section aria-live="polite" className="rounded-lg bg-muted p-4">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold">
              <CheckCircle className="size-5 text-label-alternative" />
              분석 미리보기
            </h2>
            {error ? (
              <p className="mt-2 text-[14px] text-destructive">{error}</p>
            ) : !current ? (
              <p className="mt-2 text-[14px] text-label-alternative">성분을 읽는 중이에요…</p>
            ) : (
              <Preview data={current} productName={name} />
            )}
          </section>
        )}
        <label
          htmlFor="custom-share"
          className="flex cursor-pointer gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-muted"
        >
          <Checkbox id="custom-share" checked={share} onCheckedChange={(v) => setShare(v === true)} className="mt-0.5" />
          <span>
            <span className="flex items-center gap-1.5 text-[15px] font-semibold">
              <CloudArrowUp className="size-5 text-label-alternative" />이 제품을 찰떡 DB에 제안하기
            </span>
            <span className="mt-1 block text-[13px] leading-relaxed text-label-alternative">
              제품명·브랜드·카테고리·전성분만 보내요. 확인을 거쳐 DB에 추가되면 다른 분들도 검색으로 찾을 수 있어요. 개인 정보는 보내지 않아요.
            </span>
          </span>
        </label>
      </div>

      <BottomBar>
        <Button className="w-full" onClick={save} disabled={!canSave}>
          내 화장대에 담기
        </Button>
      </BottomBar>
    </>
  );
}

function Preview({ data, productName }: { data: AnalyzeResponse; productName: string }) {
  if (data.ingredients.length < MIN_INGREDIENTS) {
    return <p className="mt-2 text-[14px] text-label-alternative">성분을 {MIN_INGREDIENTS}개 이상 인식해야 담을 수 있어요.</p>;
  }
  const highlights = findHighlights(data.ingredients, productName);
  return (
    <div className="mt-2 space-y-3 text-[14px]">
      <p className="text-label-alternative">
        성분 <b className="text-foreground">{data.ingredients.length}개</b>를 인식했고, 그중{" "}
        <b className="text-foreground">{data.matched.length}개</b>가 찰떡 성분 사전에 있어요.
      </p>
      {(highlights.length > 0 || data.effectTags.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {highlights.map((h) => (
            <HighlightBadge key={h.label} highlight={h} />
          ))}
          {data.effectTags.map((t) => (
            <EffectBadge key={t}>{t}</EffectBadge>
          ))}
        </div>
      )}
      {data.cautionTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {data.cautionTags.map((t) => (
            <CautionBadge key={t}>{t}</CautionBadge>
          ))}
        </div>
      )}
      {data.notes.length > 0 && (
        <ul className="space-y-1 text-[13px] text-label-alternative">
          {data.notes.map((n) => (
            <li key={n} className="flex gap-1">
              <Info className="mt-0.5 size-4 shrink-0" />
              {n}
            </li>
          ))}
        </ul>
      )}
      <Collapsible>
        <CollapsibleTrigger className="text-[13px] text-label-alternative underline underline-offset-4">
          인식한 성분 보기
        </CollapsibleTrigger>
        <CollapsibleContent>
          <p className="mt-2 leading-relaxed text-label-neutral">{data.ingredients.map((i) => i.name).join(", ")}</p>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      {id ? (
        <Label htmlFor={id} className="mb-2.5">
          {label}
          {required && <span className="text-primary">*</span>}
        </Label>
      ) : (
        <p className="mb-2.5 flex items-center gap-1 text-[15px] font-semibold leading-none">
          {label}
          {required && <span className="text-primary">*</span>}
        </p>
      )}
      {hint && <p className="-mt-1 mb-2.5 text-[13px] text-label-assistive">{hint}</p>}
      {children}
    </div>
  );
}
