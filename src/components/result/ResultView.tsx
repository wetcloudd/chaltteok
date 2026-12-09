"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { SelectChip, Tag } from "@/components/Chip";
import { Disclaimer } from "@/components/Disclaimer";
import { EmptyState } from "@/components/EmptyState";
import { ShelfSummary } from "./ShelfSummary";
import { RecommendationCard } from "./RecommendationCard";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/constants";
import { useProfile, useShelf } from "@/lib/storage";
import { track } from "@/lib/analytics";
import type { Category, RecommendRequest, RecommendResponse } from "@/lib/types";

type Tab = "owned" | "concern";

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "owned", label: "내 제품과 찰떡" },
  { key: "concern", label: "고민별 추천" },
];

export function ResultView() {
  const profile = useProfile();
  const shelf = useShelf();
  const [tab, setTab] = useState<Tab>("owned");
  const [category, setCategory] = useState<Category | "전체">("전체");
  const [result, setResult] = useState<{ key: string; data: RecommendResponse } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  const request = useMemo<RecommendRequest | null>(() => {
    if (!profile || !shelf) return null;
    return {
      skinType: profile.skinType,
      concerns: profile.concerns,
      shelf: shelf.map((s) =>
        s.type === "db"
          ? { type: "db" as const, id: s.id }
          : { type: "custom" as const, name: s.name, category: s.category, ingredients: s.ingredients },
      ),
    };
  }, [profile, shelf]);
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

  const data = result && result.key === requestKey ? result.data : null;

  // 탭이 보일 때마다 노출 이벤트
  useEffect(() => {
    if (!data) return;
    track("recommendation_viewed", { tab, result_count: data[tab].length });
  }, [data, tab]);

  if (profile === undefined || shelf === undefined) return null;

  if (profile === null) {
    return (
      <EmptyState
        message="피부 정보를 먼저 알려주시면 찰떡 추천을 드릴게요."
        action={<ButtonLink href="/onboarding">피부 정보 입력하기</ButtonLink>}
      />
    );
  }

  const list = data ? data[tab].filter((r) => category === "전체" || r.product.category === category) : [];

  return (
    <>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">찰떡 추천</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Tag>{profile.skinType}</Tag>
            {profile.concerns.map((c) => (
              <Tag key={c}>{c}</Tag>
            ))}
          </div>
        </div>
        <Link href="/onboarding" className="shrink-0 pt-1 text-[13px] text-sub underline underline-offset-4">
          수정
        </Link>
      </div>

      <div role="tablist" className="sticky top-14 z-10 -mx-5 mb-5 flex border-b border-line bg-white px-5">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex-1 border-b-2 py-3 text-[15px] transition-colors ${
              tab === t.key ? "border-ink font-semibold text-ink" : "border-transparent text-faint"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {failedKey === requestKey && !data ? (
        <EmptyState message="추천을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." />
      ) : !data ? (
        <LoadingList />
      ) : (
        <>
          {tab === "owned" &&
            (data.shelf.productCount === 0 ? (
              <div className="mb-6">
                <EmptyState
                  message="내 화장대가 비어 있어요. 제품을 담으면 부족한 효과까지 분석해 드려요."
                  action={
                    <ButtonLink href="/shelf" variant="secondary">
                      제품 담으러 가기
                    </ButtonLink>
                  }
                />
              </div>
            ) : (
              <ShelfSummary analysis={data.shelf} concerns={profile.concerns} />
            ))}

          <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1">
            {(["전체", ...CATEGORIES] as const).map((c) => (
              <SelectChip
                key={c}
                selected={category === c}
                onClick={() => setCategory(c)}
                className="shrink-0 !px-3 !py-1.5 text-[13px]"
              >
                {c === "전체" ? "전체" : CATEGORY_LABEL[c]}
              </SelectChip>
            ))}
          </div>

          {list.length === 0 ? (
            <EmptyState message="이 조건에 맞는 제품이 아직 없어요. 다른 카테고리를 확인해 보세요." />
          ) : (
            <ol className="space-y-3">
              {list.map((r, i) => (
                <RecommendationCard key={r.product.id} rec={r} rank={i + 1} tab={tab} />
              ))}
            </ol>
          )}
        </>
      )}

      <Disclaimer />
    </>
  );
}

function LoadingList() {
  return (
    <div className="space-y-3" aria-label="추천을 불러오는 중">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-[12px] bg-soft" />
      ))}
    </div>
  );
}
