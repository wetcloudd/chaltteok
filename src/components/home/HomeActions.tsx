"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { BottomBar } from "@/components/BottomBar";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { useProfile } from "@/lib/storage";

export function HomeActions() {
  const profile = useProfile();

  useEffect(() => {
    track("landing_viewed");
  }, []);

  return (
    <BottomBar>
      {profile ? (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" asChild>
            <Link href="/onboarding">피부 정보 수정</Link>
          </Button>
          <Button className="flex-[1.4]" asChild>
            <Link href="/result">
              내 찰떡 추천 보기
              <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : (
        <Button className="w-full" asChild>
          <Link href="/onboarding" onClick={() => track("onboarding_started")}>
            내 피부 찰떡 찾기
            <ArrowRight />
          </Link>
        </Button>
      )}
    </BottomBar>
  );
}
