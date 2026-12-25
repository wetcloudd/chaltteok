import type { Highlight } from "./concentration";
export type { Highlight } from "./concentration";

export const EFFECT_TAGS = [
  "보습",
  "장벽",
  "진정",
  "미백·잡티",
  "주름·탄력",
  "각질",
  "피지·모공",
  "트러블",
  "항산화",
] as const;

export const CAUTION_TAGS = [
  "향료(알레르기 유발)",
  "에센셜오일",
  "알코올",
  "산 성분(자극 가능)",
  "레티노이드(자극·광민감)",
] as const;

export type EffectTag = (typeof EFFECT_TAGS)[number];
export type CautionTag = (typeof CAUTION_TAGS)[number];

export type Category = "스킨/토너" | "에센스/세럼/앰플" | "로션/크림" | "기타";

export type SkinType = "건성" | "지성" | "수부지" | "복합성" | "민감성";

export type Concern = "여드름·트러블" | "미백·잡티" | "모공·피지" | "주름·탄력" | "건조·장벽" | "진정";

/** 제품 안의 성분 하나 */
export interface ProductIngredient {
  order: number; // 배합 순서 (1부터)
  name: string; // 정리된 이름 (함량 포함 가능)
  key: string; // 사전 매칭용 이름 (함량 제외)
}

/** products.json 한 줄 */
export interface Product {
  id: string;
  brand: string;
  name: string;
  category: Category;
  texture: string | null;
  volume: string | null;
  price: number | null;
  oliveyoung_url: string;
  /** 제품 이미지. public/products/{id}.jpg 처럼 앱 안의 경로 또는 사용 허락을 받은 이미지 주소 */
  image_url?: string | null;
  ingredients_raw: string | null;
  ingredients: ProductIngredient[];
  ingredient_count: number;
  source: string;
  status: "approved" | "needs_ingredients";
  verified_at: string | null;
}

/** ingredients.json 한 줄 */
export interface DictEntry {
  name: string;
  effect_tags: EffectTag[];
  caution_tags: CautionTag[];
  is_functional: boolean;
  functional_type: string | null;
  weight: number;
  product_count: number;
  note: string;
  review_status: string;
}

/** 브라우저에 저장하는 피부 정보 */
export interface SkinProfile {
  skinType: SkinType;
  concerns: Concern[];
  updatedAt: string;
}

/** 내 화장대에 담긴 제품 */
export type ShelfItem =
  | {
      type: "db";
      id: string;
      brand: string;
      name: string;
      category: Category;
      imageUrl?: string | null;
      highlights?: Highlight[];
      addedAt: string;
    }
  | {
      type: "custom";
      id: string; // custom-로 시작
      brand: string;
      name: string;
      category: Category;
      ingredientsRaw: string;
      ingredients: ProductIngredient[];
      addedAt: string;
    };

/** 검색 결과로 내려주는 가벼운 제품 정보 */
/** 포인트 성분: 잘 알려진 유효성분 (PDRN, 세콜지, 히알루론산 등) */
export interface Active {
  label: string; // 화면에 보여줄 짧은 이름: "PDRN", "5중 히알루론산"
  order: number; // 해당 성분 중 가장 앞 순번
  description: string;
  keys: string[]; // 해당하는 전성분 key들
}

export interface ProductSummary {
  id: string;
  brand: string;
  name: string;
  category: Category;
  imageUrl: string | null;
  highlights: Highlight[];
  actives: Active[];
}

/** 전성분 분석 결과 */
export interface IngredientAnalysis {
  ingredients: ProductIngredient[];
  matched: Array<ProductIngredient & { entry: DictEntry }>;
  effectTags: EffectTag[];
  cautionTags: CautionTag[];
  functional: string[];
  unmatchedCount: number;
  notes: string[]; // 정리 과정에서 처리한 내용 (세트 구성품 제거 등)
}

/** 성분 상세 설명 */
export interface IngredientDetail {
  name: string;
  source: "ingredient" | "family" | "dictionary"; // 개별 설명 / 같은 계열 설명 / 사전 메모
  title: string; // 한 줄 정체: "비타민 B3의 한 종류예요."
  description: string | null; // 효과 설명
  tip: string | null; // 사용 팁
  caution: string | null; // 주의
}

/** 추천 이유 한 줄 */
export interface Reason {
  ingredient: string;
  order: number;
  tags: EffectTag[];
  why?: string; // 내 고민 기준으로 왜 좋은지 한 줄 (결과 카드에 표시)
}

/** 같은 추천 목록 안에서 이 제품만 가진 차이점 한 줄 */
export interface ProductPoint {
  kind: "highlight" | "unique" | "front" | "main";
  text: string; // 화면에 그대로 보여줄 문장
  ingredient?: string; // 설명의 주인공 성분
}

export interface Recommendation {
  product: ProductSummary;
  score: number;
  point: ProductPoint | null;
  reasons: Reason[];
  cautions: CautionTag[];
  fills: EffectTag[]; // 내 화장대에 부족한 효과 중 채워주는 것
}

export interface ShelfAnalysis {
  productCount: number;
  levels: Record<EffectTag, number>; // 0~3
  missing: EffectTag[];
  overlaps: Array<{ ingredient: string; products: string[] }>;
  warnings: string[];
  cautions: Array<{ tag: CautionTag; products: string[] }>;
}

export interface RecommendResponse {
  shelf: ShelfAnalysis;
  owned: Recommendation[];
  concern: Recommendation[];
  details: Record<string, IngredientDetail>; // 추천 이유·겹치는 성분에 나온 성분 설명
  cautionDetails: Partial<Record<CautionTag, string>>;
}

/** 추천 API 요청 본문 */
export interface RecommendRequest {
  skinType: SkinType;
  concerns: Concern[];
  /** 추천에서 뺄 제품 (내 화장대 전체). shelf는 분석할 조합만 보낸다 */
  excludeIds?: string[];
  shelf: Array<
    | { type: "db"; id: string }
    | { type: "custom"; name: string; category: Category; ingredients: ProductIngredient[] }
  >;
}
