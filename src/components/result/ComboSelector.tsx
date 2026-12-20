"use client";

import { Stack } from "@/components/icons";
import { ProductImage } from "@/components/ProductImage";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { CATEGORY_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ShelfItem } from "@/lib/types";

/**
 * 내 화장대에서 분석할 제품 조합 고르기.
 * 예: 아침 루틴(토너+선크림)만, 저녁 루틴(세럼+크림)만 따로 확인
 */
export function ComboSelector({
  shelf,
  selected,
  onChange,
}: {
  shelf: ShelfItem[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const allSelected = selected.size === shelf.length;

  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    onChange(next);
  };

  return (
    <Card className="mb-4 gap-3">
      <CardHeader className="flex-row items-start">
        <div className="flex-1">
          <CardTitle className="flex items-center gap-1.5">
            <Stack className="size-5" />
            분석할 조합
          </CardTitle>
          <CardDescription className="mt-1">함께 쓰는 제품만 골라보세요. 아침·저녁 루틴을 따로 확인할 수 있어요.</CardDescription>
        </div>
        <CardAction>
          <Button
            variant="link"
            size="sm"
            className="h-auto px-0"
            onClick={() => onChange(allSelected ? new Set() : new Set(shelf.map((s) => s.id)))}
          >
            {allSelected ? "모두 해제" : "모두 선택"}
          </Button>
        </CardAction>
      </CardHeader>
      <ul className="space-y-2">
        {shelf.map((item) => {
          const on = selected.has(item.id);
          const id = `combo-${item.id}`;
          return (
            <li key={item.id}>
              <label
                htmlFor={id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                  on ? "border-primary bg-primary-soft" : "border-border hover:bg-muted",
                )}
              >
                <Checkbox id={id} checked={on} onCheckedChange={(v) => toggle(item.id, v === true)} />
                <ProductImage
                  src={item.type === "db" ? item.imageUrl : null}
                  brand={item.brand || item.name}
                  category={item.category}
                  imageKey={item.name}
                  alt=""
                  size={36}
                  className={cn(!on && "opacity-50")}
                />
                <span className="min-w-0 flex-1">
                  <span className={cn("line-clamp-1 text-[15px]", on ? "font-semibold" : "text-label-alternative")}>
                    {item.name}
                  </span>
                  <span className="text-[13px] text-label-assistive">
                    {CATEGORY_LABEL[item.category]}
                    {item.type === "custom" && " · 직접 입력"}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
