"use client";

import Link from "next/link";
import { useShelf } from "@/lib/storage";

export function ShelfLink() {
  const shelf = useShelf();
  const count = shelf?.length ?? 0;
  return (
    <Link href="/shelf" className="flex items-center gap-1.5 text-[13px] text-sub hover:text-ink">
      내 화장대
      {count > 0 && (
        <span className="min-w-5 rounded-full bg-ink px-1.5 text-center text-[11px] font-semibold leading-5 text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
