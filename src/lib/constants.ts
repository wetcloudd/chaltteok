import type { CautionTag, Category, Concern, EffectTag, SkinType } from "./types";

export const SKIN_TYPES: Array<{ value: SkinType; description: string }> = [
  { value: "건성", description: "세안 후 당기고 각질이 잘 일어나요" },
  { value: "지성", description: "하루 종일 번들거리고 모공이 신경 쓰여요" },
  { value: "수부지", description: "겉은 번들거리는데 속은 건조해요" },
  { value: "복합성", description: "T존은 번들, 볼은 건조해요" },
  { value: "민감성", description: "쉽게 붉어지고 따가움을 자주 느껴요" },
];

export const CONCERNS: Concern[] = ["여드름·트러블", "미백·잡티", "모공·피지", "주름·탄력", "건조·장벽", "진정"];

export const MAX_CONCERNS = 3;

/** 피부고민 → 효과 태그와 가중치 (PRD 7.1) */
export const CONCERN_TAGS: Record<Concern, Array<{ tag: EffectTag; weight: number }>> = {
  "여드름·트러블": [
    { tag: "트러블", weight: 1 },
    { tag: "피지·모공", weight: 0.5 },
    { tag: "진정", weight: 0.5 },
    { tag: "각질", weight: 0.5 },
  ],
  "미백·잡티": [
    { tag: "미백·잡티", weight: 1 },
    { tag: "항산화", weight: 0.5 },
  ],
  "모공·피지": [
    { tag: "피지·모공", weight: 1 },
    { tag: "각질", weight: 0.5 },
  ],
  "주름·탄력": [
    { tag: "주름·탄력", weight: 1 },
    { tag: "항산화", weight: 0.5 },
  ],
  "건조·장벽": [
    { tag: "보습", weight: 1 },
    { tag: "장벽", weight: 1 },
  ],
  진정: [
    { tag: "진정", weight: 1 },
    { tag: "장벽", weight: 0.5 },
  ],
};

/** 피부타입 → 주의 성분 감점 (PRD 7.2) */
export const SKIN_TYPE_PENALTY: Record<SkinType, Partial<Record<CautionTag, number>>> = {
  민감성: {
    "향료(알레르기 유발)": 2,
    에센셜오일: 2,
    알코올: 2,
    "산 성분(자극 가능)": 1.5,
    "레티노이드(자극·광민감)": 1.5,
  },
  건성: { 알코올: 1.5, "산 성분(자극 가능)": 1 },
  수부지: { 알코올: 1 },
  지성: {},
  복합성: {},
};

export const CATEGORIES: Category[] = ["스킨/토너", "에센스/세럼/앰플", "로션/크림"];
export const CUSTOM_CATEGORIES: Category[] = [...CATEGORIES, "기타"];

export const CATEGORY_LABEL: Record<Category, string> = {
  "스킨/토너": "스킨·토너",
  "에센스/세럼/앰플": "에센스·세럼·앰플",
  "로션/크림": "로션·크림",
  기타: "기타",
};

/** 배합 순서 가중치 (PRD 7.3) */
export function orderWeight(order: number): number {
  if (order <= 5) return 3;
  if (order <= 15) return 2;
  return 1;
}

/** 태그당 점수 상한 */
export const TAG_CAP = 6;

export const RESULT_LIMIT = 10;

export const DISCLAIMER =
  "찰떡은 올리브영 공식 서비스가 아니며, 성분 정보는 참고용입니다. 피부 이상 시 사용을 중단하고 전문의와 상담하세요.";
