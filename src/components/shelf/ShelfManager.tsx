"use client";

import Link from "next/link";
import { BottomBar, ButtonLink } from "@/components/Button";
import { PageTitle } from "@/components/PageTitle";
import { EmptyState } from "@/components/EmptyState";
import { ProductSearch } from "./ProductSearch";
import { ShelfList } from "./ShelfList";
import { useProfile, useShelf } from "@/lib/storage";
import { track } from "@/lib/analytics";

export function ShelfManager() {
  const shelf = useShelf();
  const profile = useProfile();

  return (
    <>
      <PageTitle
        title="내 화장대"
        description="갖고 있는 제품을 담으면, 부족한 효과를 채워줄 제품을 찾아드려요."
      />

      <ProductSearch />

      <div className="mt-3 text-right">
        <Link
          href="/shelf/new?from=shelf"
          onClick={() => track("custom_product_started", { from: "shelf" })}
          className="text-[13px] text-sub underline underline-offset-4 hover:text-ink"
        >
          검색에 없는 제품 직접 입력하기
        </Link>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-[15px] font-semibold">
          담은 제품 <span className="text-brand">{shelf?.length ?? 0}</span>
        </h2>
        {shelf === undefined ? null : shelf.length === 0 ? (
          <EmptyState message="아직 담은 제품이 없어요. 건너뛰어도 고민별 추천은 받을 수 있어요." />
        ) : (
          <ShelfList items={shelf} />
        )}
      </section>

      <BottomBar>
        {profile === null ? (
          <ButtonLink href="/onboarding">피부 정보 먼저 입력하기</ButtonLink>
        ) : (
          <ButtonLink href="/result">
            {shelf && shelf.length > 0 ? "찰떡 추천 보기" : "건너뛰고 추천 보기"}
          </ButtonLink>
        )}
      </BottomBar>
    </>
  );
}
