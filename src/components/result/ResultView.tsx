"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CaretDown, PencilSimple } from "@/components/icons";
import { Disclaimer } from "@/components/Disclaimer";
import { OrderNotice } from "@/components/OrderNotice";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import { ComboSelector } from "./ComboSelector";
import { FeedbackCard } from "./FeedbackCard";
import { RecommendationCard } from "./RecommendationCard";
import { ShelfSummary } from "./ShelfSummary";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/constants";
import { useProfile, useShelf } from "@/lib/storage";
import { track } from "@/lib/analytics";
import type { Category, RecommendRequest, RecommendResponse } from "@/lib/types";

type Tab = "owned" | "concern";

/** 처음에 보여줄 추천 개수. 나머지는 '더보기'로 */
const FIRST_SHOW = 5;

export function ResultView() {
  const profile = useProfile();
  const shelf = useShelf();
  const [tab, setTab] = useState<Tab>("owned");
  const [category, setCategory] = useState<Category | "전체">("전체");
  const [result, setResult] = useState<{ key: string; data: RecommendResponse } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  // 분석할 조합에서 '뺀' 제품 id. 새로 담은 제품은 기본으로 포함되도록 '선택'이 아니라 '제외'를 저장한다
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set());
  // '더보기'를 누른 목록 (탭+카테고리 조합별로 기억)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const selected = useMemo(
    () => new Set((shelf ?? []).map((s) => s.id).filter((id) => !excluded.has(id))),
    [shelf, excluded],
  );

  const changeCombo = (next: Set<string>) => {
    const all = shelf ?? [];
    setExcluded(new Set(all.map((s) => s.id).filter((id) => !next.has(id))));
    track("combination_changed", { selected_count: next.size, total_count: all.length });
  };

  const request = useMemo<RecommendRequest | null>(() => {
    if (!profile || !shelf) return null;
    return {
      skinType: profile.skinType,
      concerns: profile.concerns,
      shelf: shelf
        .filter((s) => selected.has(s.id))
        .map((s) =>
          s.type === "db"
            ? { type: "db" as const, id: s.id }
            : { type: "custom" as const, name: s.name, category: s.category, ingredients: s.ingredients },
        ),
      excludeIds: shelf.filter((s) => s.type === "db").map((s) => s.id),
    };
  }, [profile, shelf, selected]);
  const requestKey = request ? JSON.stringify(request) : null;

  useEffect(() => {
    if (!request || !requestKey) return;
    const controller = new AbortController();
    fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: requestKey,
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setResult({ key: requestKey, data: (await res.json()) as RecommendResponse });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailedKey(requestKey);
      });
    return () => controller.abort();
  }, [request, requestKey]);

  // 조합을 바꾸는 동안에는 이전 결과를 그대로 보여줘 화면이 깜빡이지 않게 한다
  const data = result?.data ?? null;
  const stale = result !== null && result.key !== requestKey;

  useEffect(() => {
    if (!data || stale) return;
    track("recommendation_viewed", { tab, result_count: data[tab].length });
  }, [data, tab, stale]);

  if (profile === undefined || shelf === undefined) return null;

  if (profile === null) {
    return (
      <EmptyState
        message="피부 정보를 먼저 알려주시면 찰떡 추천을 드릴게요."
        action={
          <Button className="w-full" asChild>
            <Link href="/onboarding">피부 정보 입력하기</Link>
          </Button>
        }
      />
    );
  }

  const renderList = (t: Tab) => {
    if (!data) return null;
    const list = data[t].filter((r) => category === "전체" || r.product.category === category);
    if (list.length === 0) {
      return <EmptyState message="이 조건에 맞는 제품이 아직 없어요. 다른 카테고리를 확인해 보세요." />;
    }
    const listKey = `${t}:${category}`;
    const open = expanded.has(listKey);
    const shown = open ? list : list.slice(0, FIRST_SHOW);
    const rest = list.length - shown.length;
    return (
      <>
        <OrderNotice className="mb-3" />
        <ol className="space-y-3">
          {shown.map((r, i) => (
            <RecommendationCard
              key={r.product.id}
              rec={r}
              rank={i + 1}
              tab={t}
              cautionDetails={data.cautionDetails}
            />
          ))}
        </ol>
        {rest > 0 && (
          <Button
            variant="outline"
            className="mt-3 w-full"
            onClick={() => {
              setExpanded((prev) => new Set(prev).add(listKey));
              track("recommendations_expanded", { tab: t, category, hidden_count: rest });
            }}
          >
            추천 {rest}개 더보기
            <CaretDown />
          </Button>
        )}
      </>
    );
  };

  const categoryFilter = (
    <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
      {(["전체", ...CATEGORIES] as const).map((c) => (
        <Toggle key={c} size="sm" pressed={category === c} onPressedChange={() => setCategory(c)}>
          {c === "전체" ? "전체" : CATEGORY_LABEL[c]}
        </Toggle>
      ))}
    </div>
  );

  return (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">찰떡 추천</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="outline">{profile.skinType}</Badge>
            {profile.concerns.map((c) => (
              <Badge key={c} variant="default">
                {c}
              </Badge>
            ))}
          </div>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/onboarding">
            <PencilSimple />
            수정
          </Link>
        </Button>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList className="sticky top-14 z-10 -mx-5 mb-5 w-auto bg-background px-5">
          <TabsTrigger value="owned">내 제품과 찰떡</TabsTrigger>
          <TabsTrigger value="concern">고민별 추천</TabsTrigger>
        </TabsList>

        {failedKey === requestKey && !data ? (
          <EmptyState message="추천을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." />
        ) : !data ? (
          <LoadingList />
        ) : (
          <div className={stale ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={stale}>
            <TabsContent value="owned">
              {shelf.length > 1 && <ComboSelector shelf={shelf} selected={selected} onChange={changeCombo} />}
              {shelf.length > 0 && data.shelf.productCount === 0 ? (
                <div className="mb-6">
                  <EmptyState message="분석할 제품을 1개 이상 골라주세요. 지금은 고민만 기준으로 추천하고 있어요." />
                </div>
              ) : data.shelf.productCount === 0 ? (
                <div className="mb-6">
                  <EmptyState
                    message="내 화장대가 비어 있어요. 제품을 담으면 부족한 효과까지 분석해 드려요."
                    action={
                      <Button variant="outline" className="w-full" asChild>
                        <Link href="/shelf">제품 담으러 가기</Link>
                      </Button>
                    }
                  />
                </div>
              ) : (
                <ShelfSummary analysis={data.shelf} concerns={profile.concerns} />
              )}
              <h2 className="mb-3 mt-8 text-[17px] font-bold">내 화장대에 더하면 좋은 제품</h2>
              {categoryFilter}
              {renderList("owned")}
            </TabsContent>
            <TabsContent value="concern">
              <h2 className="mb-3 text-[17px] font-bold">{profile.concerns.join(" · ")} 고민에 맞는 제품</h2>
              {categoryFilter}
              {renderList("concern")}
            </TabsContent>
          </div>
        )}
      </Tabs>

      {data && (
        <FeedbackCard
          context={{ tab, skinType: profile.skinType, concerns: profile.concerns, shelfCount: shelf.length }}
        />
      )}

      <Disclaimer />
    </>
  );
}

function LoadingList() {
  return (
    <div className="space-y-3" aria-label="추천을 불러오는 중">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-40" />
      ))}
    </div>
  );
}
