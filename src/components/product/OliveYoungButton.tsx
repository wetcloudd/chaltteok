"use client";

import { useSearchParams } from "next/navigation";
import { ArrowSquareOut } from "@/components/icons";
import { BottomBar } from "@/components/BottomBar";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";

export function OliveYoungButton({ productId, url }: { productId: string; url: string }) {
  const params = useSearchParams();
  const tab = params.get("tab") ?? "direct";
  const rank = Number(params.get("rank") ?? 0) || null;

  return (
    <BottomBar>
      <Button className="w-full" asChild>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("oliveyoung_clicked", { product_id: productId, rank, tab })}
        >
          올리브영에서 보기
          <ArrowSquareOut />
        </a>
      </Button>
    </BottomBar>
  );
}
