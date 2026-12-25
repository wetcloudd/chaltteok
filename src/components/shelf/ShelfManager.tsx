"use client";

import Link from "next/link";
import { PencilSimple } from "@/components/icons";
import { BottomBar } from "@/components/BottomBar";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { ProductSearch } from "./ProductSearch";
import { ShelfList } from "./ShelfList";
import { useProfile, useShelf } from "@/lib/storage";
import { track } from "@/lib/analytics";

export function ShelfManager() {
  const shelf = useShelf();
  const profile = useProfile();

  return (
    <>
      <PageHeader title="내 화장대" description="갖고 있는 제품을 담으면, 부족한 효과를 채워줄 제품을 찾아드려요. 담을 제품이 없어도 괜찮아요." />

      <ProductSearch />

      <Button variant="link" size="sm" asChild className="mt-1 self-end px-0">
        <Link href="/shelf/new?from=shelf" onClick={() => track("custom_product_started", { from: "shelf" })}>
          <PencilSimple />
          검색에 없는 제품 직접 입력하기
        </Link>
      </Button>

      <section className="mt-6">
        <h2 className="mb-3 text-[17px] font-bold">
          담은 제품 <span className="text-primary">{shelf?.length ?? 0}</span>
        </h2>
        {shelf === undefined ? null : shelf.length === 0 ? (
          <EmptyState message="아직 담은 제품이 없어요. 건너뛰어도 고민별 추천은 받을 수 있어요." />
        ) : (
          <ShelfList items={shelf} />
        )}
      </section>

      <BottomBar>
        {profile === null ? (
          <Button className="w-full" asChild>
            <Link href="/onboarding">피부 정보 먼저 입력하기</Link>
          </Button>
        ) : (
          <Button className="w-full" asChild>
            <Link href="/result" onClick={() => track("shelf_completed", { product_count: shelf?.length ?? 0 })}>
              {shelf && shelf.length > 0 ? "찰떡 추천 보기" : "건너뛰고 추천 보기"}
            </Link>
          </Button>
        )}
      </BottomBar>
    </>
  );
}
