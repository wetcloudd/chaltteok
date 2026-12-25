"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BottomBar } from "@/components/BottomBar";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Toggle } from "@/components/ui/toggle";
import { Check } from "@/components/icons";
import { CONCERNS, MAX_CONCERNS, SKIN_TYPES } from "@/lib/constants";
import { setUserProps, track } from "@/lib/analytics";
import { saveProfile, useProfile } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { Concern, SkinProfile, SkinType } from "@/lib/types";

export function OnboardingFlow() {
  const profile = useProfile();
  // 저장된 정보를 읽기 전에는 폼을 그리지 않는다 (기존 값으로 시작하기 위해)
  if (profile === undefined) return null;
  return <Steps initial={profile} />;
}

function Steps({ initial }: { initial: SkinProfile | null }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [skinType, setSkinType] = useState<SkinType | null>(initial?.skinType ?? null);
  const [concerns, setConcerns] = useState<Concern[]>(initial?.concerns ?? []);

  const toggleConcern = (c: Concern, on: boolean) => {
    setConcerns((prev) => {
      if (!on) return prev.filter((x) => x !== c);
      if (prev.length >= MAX_CONCERNS || prev.includes(c)) return prev;
      return [...prev, c];
    });
  };

  const goNext = () => {
    if (!skinType) return;
    track("skin_type_selected", { skin_type: skinType });
    setStep(2);
    window.scrollTo({ top: 0 });
  };

  const finish = () => {
    if (!skinType || concerns.length === 0) return;
    saveProfile({ skinType, concerns, updatedAt: new Date().toISOString() });
    track("concerns_selected", { concerns, count: concerns.length });
    setUserProps({ skin_type: skinType, concerns });
    track("onboarding_completed", { skin_type: skinType, concern_count: concerns.length });
    router.push("/shelf");
  };

  return (
    <>
      <div className="mb-7 flex gap-1.5" aria-label={`2단계 중 ${step}단계`}>
        {[1, 2].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-secondary")} />
        ))}
      </div>

      {step === 1 ? (
        <>
          <PageHeader eyebrow="1 / 2" title="피부타입이 어떻게 되나요?" description="가장 가까운 하나를 골라주세요." />
          <RadioGroup value={skinType ?? ""} onValueChange={(v) => setSkinType(v as SkinType)} aria-label="피부타입">
            {SKIN_TYPES.map((s) => {
              const selected = skinType === s.value;
              return (
                <label
                  key={s.value}
                  className={cn(
                    "flex cursor-pointer items-center gap-4 rounded-lg border px-4 py-4 transition-colors",
                    selected ? "border-primary bg-primary-soft" : "border-border hover:bg-muted",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[16px] font-semibold", selected && "text-primary")}>{s.value}</span>
                    <span className="mt-0.5 block text-[14px] text-label-alternative">{s.description}</span>
                  </span>
                  <RadioGroupItem value={s.value} aria-label={s.value} />
                </label>
              );
            })}
          </RadioGroup>
          <BottomBar>
            <Button className="w-full" onClick={goNext} disabled={!skinType}>
              다음
            </Button>
          </BottomBar>
        </>
      ) : (
        <>
          <PageHeader
            eyebrow="2 / 2"
            title="요즘 가장 신경 쓰이는 피부 고민은?"
            description={`최대 ${MAX_CONCERNS}개까지 고를 수 있어요.`}
          />
          <div className="flex flex-wrap gap-2">
            {CONCERNS.map((c) => {
              const on = concerns.includes(c);
              return (
                <Toggle
                  key={c}
                  pressed={on}
                  onPressedChange={(next) => toggleConcern(c, next)}
                  disabled={!on && concerns.length >= MAX_CONCERNS}
                >
                  {on && <Check />}
                  {c}
                </Toggle>
              );
            })}
          </div>
          <p className="mt-4 text-[14px] text-label-assistive">
            {concerns.length}/{MAX_CONCERNS} 선택됨
          </p>
          <BottomBar>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                이전
              </Button>
              <Button className="flex-[2]" onClick={finish} disabled={concerns.length === 0}>
                다음
              </Button>
            </div>
          </BottomBar>
        </>
      )}
    </>
  );
}
