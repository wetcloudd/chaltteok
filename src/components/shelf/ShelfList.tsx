"use client";

import { X } from "@/components/icons";
import { ProductImage } from "@/components/ProductImage";
import { CategoryBadge, HighlightBadge } from "@/components/Tags";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { findHighlights } from "@/lib/concentration";
import { removeFromShelf } from "@/lib/storage";
import { setUserProps, track } from "@/lib/analytics";
import type { ShelfItem } from "@/lib/types";

export function ShelfList({ items }: { items: ShelfItem[] }) {
  const remove = (item: ShelfItem) => {
    removeFromShelf(item.id);
    track("product_removed", { product_id: item.type === "db" ? item.id : "custom", source: item.type });
    setUserProps({ owned_product_count: items.length - 1 });
  };

  return (
    <ul className="divide-y divide-line-subtle rounded-lg border border-border">
      {items.map((item) => {
        // 직접 입력한 제품은 브라우저에서 고함량을 계산, DB 제품은 담을 때 받은 값
        const highlights = item.type === "custom" ? findHighlights(item.ingredients, item.name) : (item.highlights ?? []);
        return (
          <li key={item.id} className="flex items-center gap-3 px-3 py-3">
            <ProductImage src={item.type === "db" ? item.imageUrl : null} brand={item.brand || item.name} category={item.category} imageKey={item.name} alt={item.name} size={48} />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[15px] font-medium leading-snug">{item.name}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                <CategoryBadge category={item.category} />
                {item.type === "custom" && <Badge variant="secondary">직접 입력 · 성분 {item.ingredients.length}개</Badge>}
                {highlights.map((h) => (
                  <HighlightBadge key={h.label} highlight={h} />
                ))}
              </div>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => remove(item)} aria-label={`${item.name} 빼기`}>
              <X />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
