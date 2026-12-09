import { lookupIngredient } from "./data";
import { orderWeight, TAG_CAP } from "./constants";
import { CAUTION_TAGS, EFFECT_TAGS } from "./types";
import type { CautionTag, EffectTag, IngredientAnalysis, ProductIngredient } from "./types";

/** 성분 배열 → 사전 매칭 결과와 태그 요약 */
export function analyzeIngredients(ingredients: ProductIngredient[], notes: string[] = []): IngredientAnalysis {
  const matched: IngredientAnalysis["matched"] = [];
  const effects = new Set<EffectTag>();
  const cautions = new Set<CautionTag>();
  const functional = new Set<string>();

  for (const ing of ingredients) {
    const entry = lookupIngredient(ing.key);
    if (!entry) continue;
    matched.push({ ...ing, entry });
    entry.effect_tags.forEach((t) => effects.add(t));
    entry.caution_tags.forEach((t) => cautions.add(t));
    if (entry.functional_type) functional.add(`${entry.name} (${entry.functional_type})`);
  }

  return {
    ingredients,
    matched,
    effectTags: EFFECT_TAGS.filter((t) => effects.has(t)),
    cautionTags: CAUTION_TAGS.filter((t) => cautions.has(t)),
    functional: [...functional],
    unmatchedCount: ingredients.length - matched.length,
    notes,
  };
}

/**
 * 제품 하나의 효과 태그별 강도.
 * 성분 기여도 = 배합 순서 가중치 × 사전 weight, 태그당 TAG_CAP으로 제한
 */
export function effectStrength(ingredients: ProductIngredient[]): Record<EffectTag, number> {
  const strength = Object.fromEntries(EFFECT_TAGS.map((t) => [t, 0])) as Record<EffectTag, number>;
  for (const ing of ingredients) {
    const entry = lookupIngredient(ing.key);
    if (!entry) continue;
    const contribution = orderWeight(ing.order) * entry.weight;
    for (const tag of entry.effect_tags) strength[tag] += contribution;
  }
  for (const tag of EFFECT_TAGS) strength[tag] = Math.min(TAG_CAP, strength[tag]);
  return strength;
}

/** 강도 점수 → 0~3 단계 */
export function toLevel(score: number): number {
  if (score >= 6) return 3;
  if (score >= 3) return 2;
  if (score >= 1) return 1;
  return 0;
}
