"use client";

import { useEffect } from "react";
import { BottomBar, ButtonLink } from "@/components/Button";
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
          <ButtonLink href="/onboarding" variant="secondary" className="flex-1">
            피부 정보 수정
          </ButtonLink>
          <ButtonLink href="/result" className="flex-[1.4]">
            내 찰떡 추천 보기
          </ButtonLink>
        </div>
      ) : (
        <ButtonLink href="/onboarding" onClick={() => track("onboarding_started")}>
          내 피부 찰떡 찾기
        </ButtonLink>
      )}
    </BottomBar>
  );
}
