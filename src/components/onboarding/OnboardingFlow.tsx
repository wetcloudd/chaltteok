"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BottomBar, Button } from "@/components/Button";
import { SelectChip } from "@/components/Chip";
import { PageTitle } from "@/components/PageTitle";
import { CONCERNS, MAX_CONCERNS, SKIN_TYPES } from "@/lib/constants";
import { setUserProps, track } from "@/lib/analytics";
import { saveProfile, useProfile } from "@/lib/storage";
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

  const toggleConcern = (c: Concern) => {
    setConcerns((prev) => {
      if (prev.includes(c)) return prev.filter((x) => x !== c);
      if (prev.length >= MAX_CONCERNS) return prev;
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
    router.push("/shelf");
  };

  return (
    <>
      <div className="mb-6 flex gap-1.5" aria-label={`2단계 중 ${step}단계`}>
        {[1, 2].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-line"}`} />
        ))}
      </div>

      {step === 1 ? (
        <>
          <PageTitle eyebrow="1 / 2" title="피부타입이 어떻게 되나요?" description="가장 가까운 하나를 골라주세요." />
          <div className="space-y-2.5">
            {SKIN_TYPES.map((s) => {
              const selected = skinType === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSkinType(s.value)}
                  className={`flex w-full items-center justify-between rounded-[12px] border px-4 py-3.5 text-left transition-colors ${
                    selected ? "border-brand bg-brand-soft" : "border-line hover:bg-soft"
                  }`}
                >
                  <span>
                    <span className={`block font-semibold ${selected ? "text-brand-strong" : ""}`}>{s.value}</span>
                    <span className="mt-0.5 block text-[13px] text-sub">{s.description}</span>
                  </span>
                  <span
                    className={`h-5 w-5 shrink-0 rounded-full border-2 ${selected ? "border-brand bg-brand shadow-[inset_0_0_0_3px_white]" : "border-line"}`}
                  />
                </button>
              );
            })}
          </div>
          <BottomBar>
            <Button onClick={goNext} disabled={!skinType}>
              다음
            </Button>
          </BottomBar>
        </>
      ) : (
        <>
          <PageTitle
            eyebrow="2 / 2"
            title="요즘 가장 신경 쓰이는 피부 고민은?"
            description={`최대 ${MAX_CONCERNS}개까지 고를 수 있어요.`}
          />
          <div className="flex flex-wrap gap-2">
            {CONCERNS.map((c) => (
              <SelectChip
                key={c}
                selected={concerns.includes(c)}
                onClick={() => toggleConcern(c)}
                disabled={!concerns.includes(c) && concerns.length >= MAX_CONCERNS}
                className="disabled:opacity-40"
              >
                {c}
              </SelectChip>
            ))}
          </div>
          <p className="mt-4 text-[13px] text-faint">
            {concerns.length}/{MAX_CONCERNS} 선택됨
          </p>
          <BottomBar>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setStep(1)}>
                이전
              </Button>
              <Button className="flex-[2]" onClick={finish} disabled={concerns.length === 0}>
                내 화장대 등록하러 가기
              </Button>
            </div>
          </BottomBar>
        </>
      )}
    </>
  );
}
