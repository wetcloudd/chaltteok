"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BrandTile } from "@/components/BrandTile";
import { CATEGORY_LABEL } from "@/lib/constants";
import { addToShelf, useShelf } from "@/lib/storage";
import { setUserProps, track } from "@/lib/analytics";
import type { ProductSummary } from "@/lib/types";

type SearchState = { query: string; results: ProductSummary[]; loading: boolean };

export function ProductSearch() {
  const shelf = useShelf();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ query: "", results: [], loading: false });
  const reported = useRef(new Set<string>());

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 1) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true }));
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        const data = (await res.json()) as { results: ProductSummary[] };
        setState({ query: trimmed, results: data.results, loading: false });
        if (!reported.current.has(trimmed)) {
          reported.current.add(trimmed);
          track("product_searched", { query: trimmed, result_count: data.results.length });
          if (data.results.length === 0) track("product_not_found", { query: trimmed });
        }
      } catch {
        if (!controller.signal.aborted) setState((s) => ({ ...s, loading: false }));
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
    addToShelf({ type: "db", id: p.id, brand: p.brand, name: p.name, category: p.category, addedAt: new Date().toISOString() });
    track("product_added", { product_id: p.id, category: p.category, source: "search" });
    setUserProps({ owned_product_count: (shelf?.length ?? 0) + 1 });
  };

  return (
    <div>
      <label htmlFor="product-search" className="sr-only">
        제품명 검색
      </label>
      <div className="relative">
        <input
          id="product-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="브랜드나 제품명으로 검색 (예: 토리든)"
          autoComplete="off"
          className="h-12 w-full appearance-none rounded-[12px] border border-line bg-soft px-4 [&::-webkit-search-cancel-button]:hidden text-[15px] outline-none placeholder:text-faint focus:border-ink focus:bg-white"
        />
      </div>

      {showResults && (
        <div className="mt-2 overflow-hidden rounded-[12px] border border-line">
          {state.results.length === 0 ? (
            <div className="px-4 py-5 text-center">
              <p className="text-[14px] text-sub">&lsquo;{trimmed}&rsquo; 제품을 아직 찾을 수 없어요.</p>
              <Link
                href={`/shelf/new?from=not_found&name=${encodeURIComponent(trimmed)}`}
                onClick={() => track("custom_product_started", { from: "not_found" })}
                className="mt-3 inline-flex h-10 items-center rounded-[10px] bg-ink px-4 text-[14px] font-semibold text-white"
              >
                전성분 붙여넣어 직접 입력하기
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {state.results.map((p) => {
                const isOwned = owned.has(p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                    <BrandTile brand={p.brand} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[14px] font-medium leading-snug">{p.name}</p>
                      <p className="text-[12px] text-faint">{CATEGORY_LABEL[p.category]}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => add(p)}
                      disabled={isOwned}
                      className="h-8 shrink-0 rounded-full border border-line px-3 text-[13px] font-medium enabled:hover:border-brand enabled:hover:text-brand disabled:text-faint"
                    >
                      {isOwned ? "담음" : "담기"}
                    </button>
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
