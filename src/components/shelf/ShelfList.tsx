"use client";

import { BrandTile } from "@/components/BrandTile";
import { Tag } from "@/components/Chip";
import { CATEGORY_LABEL } from "@/lib/constants";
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
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-3 rounded-[12px] border border-line px-3 py-3">
          <BrandTile brand={item.brand || item.name} size={40} />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[14px] font-medium leading-snug">{item.name}</p>
            <div className="mt-1 flex items-center gap-1.5">
              <Tag>{CATEGORY_LABEL[item.category]}</Tag>
              {item.type === "custom" && <Tag>직접 입력 · 성분 {item.ingredients.length}개</Tag>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => remove(item)}
            aria-label={`${item.name} 빼기`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-faint hover:bg-soft hover:text-ink"
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
