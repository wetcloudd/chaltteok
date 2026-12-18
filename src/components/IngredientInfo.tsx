"use client";

import { useState, type ReactNode } from "react";
import { CaretDown, Lightbulb, WarningCircle } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type { IngredientDetail } from "@/lib/types";

/**
 * 성분 설명 펼치기 (shadcn Collapsible).
 * summary(접힌 상태 줄)는 부모가 정하고, 펼치면 정체·효과·추가 팁·주의를 보여준다.
 */
export function IngredientInfo({
  detail,
  summary,
  place,
  defaultOpen = false,
}: {
  detail: IngredientDetail | undefined;
  summary: ReactNode;
  place: "card" | "my_fit" | "ingredient_list";
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (!detail || (!detail.description && !detail.tip)) {
    return <div className="py-1.5">{summary}</div>;
  }

  return (
    <Collapsible
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) track("ingredient_detail_opened", { ingredient: detail.name, place });
      }}
    >
      <CollapsibleTrigger className="flex w-full items-start gap-2 rounded-md py-1.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20">
        <div className="min-w-0 flex-1">{summary}</div>
        <CaretDown
          aria-hidden
          className={cn("mt-0.5 size-4 shrink-0 text-label-assistive transition-transform", open && "rotate-180")}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down overflow-hidden">
        <IngredientDetailBody detail={detail} />
      </CollapsibleContent>
    </Collapsible>
  );
}

export function IngredientDetailBody({ detail }: { detail: IngredientDetail }) {
  return (
    <div className="mb-1 mt-1.5 rounded-lg bg-muted p-4 text-[14px] leading-relaxed">
      <p className="text-label-alternative">
        <b className="font-semibold text-foreground">{detail.name}</b> · {detail.title}
      </p>
      {detail.description && <p className="mt-2 text-label-neutral">{detail.description}</p>}
      {detail.tip && (
        <div className="mt-3 flex gap-2 rounded-md bg-background p-3">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>
            <span className="font-semibold text-primary">추가 팁 </span>
            <span className="text-label-neutral">{detail.tip}</span>
          </p>
        </div>
      )}
      {detail.caution && (
        <div className="mt-2 flex gap-2 rounded-md bg-background p-3">
          <WarningCircle className="mt-0.5 size-4 shrink-0 text-label-alternative" />
          <p>
            <span className="font-semibold">주의 </span>
            <span className="text-label-neutral">{detail.caution}</span>
          </p>
        </div>
      )}
      {detail.source === "family" && <p className="mt-2 text-[12px] text-label-assistive">같은 계열 성분의 공통 설명이에요.</p>}
    </div>
  );
}

/** 주의 태그 설명 펼치기 */
export function CautionInfo({ tags, texts }: { tags: string[]; texts: Partial<Record<string, string>> }) {
  const [open, setOpen] = useState(false);
  const described = tags.filter((t) => texts[t]);
  if (described.length === 0) return null;
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mt-2">
      <CollapsibleTrigger className="flex items-center gap-1 text-[13px] text-label-alternative hover:text-foreground">
        주의 성분이 뭔가요?
        <CaretDown aria-hidden className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-2 space-y-3 rounded-lg bg-muted p-4 text-[14px] leading-relaxed">
          {described.map((t) => (
            <li key={t}>
              <p className="flex items-center gap-1 font-semibold">
                <WarningCircle className="size-4 text-label-alternative" />
                {t}
              </p>
              <p className="mt-1 text-label-neutral">{texts[t]}</p>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
