"use client";

import { useSearchParams } from "next/navigation";
import { BottomBar } from "@/components/Button";
import { track } from "@/lib/analytics";

export function OliveYoungButton({ productId, url }: { productId: string; url: string }) {
  const params = useSearchParams();
  const tab = params.get("tab") ?? "direct";
  const rank = Number(params.get("rank") ?? 0) || null;

  return (
    <BottomBar>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("oliveyoung_clicked", { product_id: productId, rank, tab })}
        className="inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-strong"
      >
        올리브영에서 보기 ↗
      </a>
    </BottomBar>
  );
}
