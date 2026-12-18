"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Basket, CaretLeft } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useShelf } from "@/lib/storage";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const shelf = useShelf();
  const count = shelf?.length ?? 0;
  const isHome = pathname === "/";

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-line-subtle bg-background/95 px-3 backdrop-blur">
      {!isHome && (
        <Button variant="ghost" size="icon" onClick={goBack} aria-label="뒤로 가기" className="text-foreground">
          <CaretLeft className="size-6" />
        </Button>
      )}
      <Link href="/" className={`text-[20px] font-bold tracking-[-0.03em] ${isHome ? "px-2" : ""}`}>
        찰떡<span className="text-primary">.</span>
      </Link>
      <Button variant="ghost" size="sm" asChild className="ml-auto text-label-neutral">
        <Link href="/shelf">
          <Basket className="size-5" />
          내 화장대
          {count > 0 && (
            <span className="min-w-5 rounded-full bg-foreground px-1.5 text-center text-[11px] font-semibold leading-5 text-background">
              {count}
            </span>
          )}
        </Link>
      </Button>
    </header>
  );
}
