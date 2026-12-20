"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, MagnifyingGlass, PencilSimple, Plus } from "@/components/icons";
import { ProductImage } from "@/components/ProductImage";
import { CategoryBadge, HighlightBadge } from "@/components/Tags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addToShelf, useShelf } from "@/lib/storage";
import { setUserProps, track } from "@/lib/analytics";
import type { ProductSummary } from "@/lib/types";

type SearchState = { query: string; results: ProductSummary[] };

export function ProductSearch() {
  const shelf = useShelf();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ query: "", results: [] });
  const reported = useRef(new Set<string>());

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 1) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        const data = (await res.json()) as { results: ProductSummary[] };
        setState({ query: trimmed, results: data.results });
        if (!reported.current.has(trimmed)) {
          reported.current.add(trimmed);
          track("product_searched", { query: trimmed, result_count: data.results.length });
          if (data.results.length === 0) track("product_not_found", { query: trimmed });
        }
      } catch {
        // 입력이 바뀌어 취소된 요청은 무시
      }
    }, 250);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [trimmed]);

  const owned = new Set((shelf ?? []).map((s) => s.id));
  const showResults = trimmed.length > 0 && state.query === trimmed;

  const add = (p: ProductSummary) => {
    addToShelf({
      type: "db",
      id: p.id,
      brand: p.brand,
      name: p.name,
      category: p.category,
      imageUrl: p.imageUrl,
      highlights: p.highlights,
      addedAt: new Date().toISOString(),
    });
    track("product_added", { product_id: p.id, category: p.category, source: "search" });
    setUserProps({ owned_product_count: (shelf?.length ?? 0) + 1 });
  };

  return (
    <div>
      <label htmlFor="product-search" className="sr-only">
        제품명 검색
      </label>
      <div className="relative">
        <MagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-label-assistive" />
        <Input
          id="product-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="브랜드나 제품명으로 검색 (예: 토리든)"
          autoComplete="off"
          className="bg-muted pl-11 focus-visible:bg-background"
        />
      </div>

      {showResults && (
        <div className="mt-2 overflow-hidden rounded-lg border border-border">
          {state.results.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-6 text-center">
              <p className="text-[14px] text-label-alternative">&lsquo;{trimmed}&rsquo; 제품을 아직 찾을 수 없어요.</p>
              <Button size="sm" variant="secondary" className="mt-3" asChild>
                <Link
                  href={`/shelf/new?from=not_found&name=${encodeURIComponent(trimmed)}`}
                  onClick={() => track("custom_product_started", { from: "not_found" })}
                >
                  <PencilSimple />
                  전성분 붙여넣어 직접 입력하기
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {state.results.map((p) => {
                const isOwned = owned.has(p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-3">
                    <ProductImage src={p.imageUrl} brand={p.brand} category={p.category} imageKey={p.name} alt={p.name} size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[15px] font-medium leading-snug">{p.name}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <CategoryBadge category={p.category} />
                        {p.highlights.map((h) => (
                          <HighlightBadge key={h.label} highlight={h} />
                        ))}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isOwned ? "ghost" : "outline"}
                      onClick={() => add(p)}
                      disabled={isOwned}
                      aria-label={isOwned ? `${p.name} 담음` : `${p.name} 담기`}
                    >
                      {isOwned ? <Check /> : <Plus />}
                      {isOwned ? "담음" : "담기"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
