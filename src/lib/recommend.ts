/**
 * 추천 로직 (PRD 7장)
 *
 * 제품 점수 = 고민 효과 점수 + 내 화장대 보완 점수 − 주의 성분 감점
 */
import { approvedProducts, getProduct, lookupIngredient, toSummary } from "./data";
import { effectStrength, toLevel } from "./analyze";
import { getCautionDetail, getIngredientDetails } from "./details";
import { CONCERN_TAGS, orderWeight, RESULT_LIMIT, SKIN_TYPE_PENALTY, TAG_CAP } from "./constants";
import { EFFECT_TAGS } from "./types";
import type {
  CautionTag,
  Category,
  Concern,
  EffectTag,
  Product,
  ProductIngredient,
  Reason,
  RecommendRequest,
  RecommendResponse,
  Recommendation,
  ShelfAnalysis,
  SkinType,
} from "./types";

interface ShelfProduct {
  id: string | null; // DB 제품이면 id, 직접 입력이면 null
  name: string;
  category: Category;
  ingredients: ProductIngredient[];
}

/** 피부고민들 → 효과 태그별 가중치 (같은 태그는 큰 값) */
export function concernWeights(concerns: Concern[]): Map<EffectTag, number> {
  const weights = new Map<EffectTag, number>();
  for (const c of concerns) {
    for (const { tag, weight } of CONCERN_TAGS[c] ?? []) {
      weights.set(tag, Math.max(weights.get(tag) ?? 0, weight));
    }
  }
  return weights;
}

/** 고민의 '주 효과'(가중치 1) 태그 */
function primaryTags(concerns: Concern[]): EffectTag[] {
  return [...concernWeights(concerns)].filter(([, w]) => w >= 1).map(([t]) => t);
}

function resolveShelf(shelf: RecommendRequest["shelf"]): ShelfProduct[] {
  const result: ShelfProduct[] = [];
  for (const item of shelf) {
    if (item.type === "db") {
      const p = getProduct(item.id);
      if (p) result.push({ id: p.id, name: p.name, category: p.category, ingredients: p.ingredients });
    } else {
      result.push({ id: null, name: item.name, category: item.category, ingredients: item.ingredients ?? [] });
    }
  }
  return result;
}

const ACID: CautionTag = "산 성분(자극 가능)";
const RETINOID: CautionTag = "레티노이드(자극·광민감)";

export function analyzeShelf(shelf: ShelfProduct[], concerns: Concern[]): ShelfAnalysis {
  const totals = Object.fromEntries(EFFECT_TAGS.map((t) => [t, 0])) as Record<EffectTag, number>;
  const coreByIngredient = new Map<string, Set<string>>();
  const cautionMap = new Map<CautionTag, Set<string>>();

  for (const p of shelf) {
    const strength = effectStrength(p.ingredients);
    for (const tag of EFFECT_TAGS) totals[tag] += strength[tag];

    for (const ing of p.ingredients) {
      const entry = lookupIngredient(ing.key);
      if (!entry) continue;
      // 겹치는 성분: 기본 성분(weight<1)은 빼고, 앞쪽 15위 안의 효과 성분만
      if (entry.weight >= 1 && entry.effect_tags.length > 0 && ing.order <= 15) {
        if (!coreByIngredient.has(entry.name)) coreByIngredient.set(entry.name, new Set());
        coreByIngredient.get(entry.name)!.add(p.name);
      }
      for (const c of entry.caution_tags) {
        if (!cautionMap.has(c)) cautionMap.set(c, new Set());
        cautionMap.get(c)!.add(p.name);
      }
    }
  }

  const levels = Object.fromEntries(EFFECT_TAGS.map((t) => [t, toLevel(totals[t])])) as Record<EffectTag, number>;
  const missing = primaryTags(concerns).filter((t) => levels[t] < 2);

  const overlaps = [...coreByIngredient]
    .filter(([, names]) => names.size >= 2)
    .map(([ingredient, names]) => ({ ingredient, products: [...names] }))
    .sort((a, b) => b.products.length - a.products.length)
    .slice(0, 5);

  const warnings: string[] = [];
  const acidProducts = cautionMap.get(ACID) ?? new Set<string>();
  const retinoidProducts = cautionMap.get(RETINOID) ?? new Set<string>();
  if (retinoidProducts.size > 0 && acidProducts.size > 0) {
    warnings.push(
      "레티노이드 제품과 산 성분(AHA·BHA·비타민C) 제품을 함께 갖고 있어요. 같은 루틴에 겹쳐 바르면 자극이 생길 수 있으니 아침·저녁으로 나눠 쓰는 걸 추천해요.",
    );
  }
  if (acidProducts.size >= 2) {
    warnings.push(
      `산 성분이 들어 있는 제품이 ${acidProducts.size}개예요. 매일 여러 개를 겹쳐 쓰면 각질 케어가 과해질 수 있어요.`,
    );
  }

  return {
    productCount: shelf.length,
    levels,
    missing,
    overlaps,
    warnings,
    cautions: [...cautionMap].map(([tag, names]) => ({ tag, products: [...names] })),
  };
}

interface ScoreContext {
  weights: Map<EffectTag, number>;
  penalties: Partial<Record<CautionTag, number>>;
  missing?: EffectTag[];
  ownedCategories?: Set<Category>;
}

function scoreProduct(p: Product, ctx: ScoreContext): Recommendation {
  const tagScores = new Map<EffectTag, number>();
  const contributions = new Map<string, Reason & { value: number }>();
  const cautions = new Set<CautionTag>();
  const providedTags = new Set<EffectTag>();

  for (const ing of p.ingredients) {
    const entry = lookupIngredient(ing.key);
    if (!entry) continue;
    entry.caution_tags.forEach((c) => cautions.add(c));
    const base = orderWeight(ing.order) * entry.weight;
    if (entry.weight >= 1) entry.effect_tags.forEach((t) => providedTags.add(t));

    for (const tag of entry.effect_tags) {
      const w = ctx.weights.get(tag);
      if (!w) continue;
      const value = base * w;
      tagScores.set(tag, (tagScores.get(tag) ?? 0) + value);

      const prev = contributions.get(entry.name);
      if (prev) {
        prev.value += value;
        if (!prev.tags.includes(tag)) prev.tags.push(tag);
      } else {
        contributions.set(entry.name, { ingredient: entry.name, order: ing.order, tags: [tag], value });
      }
    }
  }

  let score = 0;
  for (const v of tagScores.values()) score += Math.min(TAG_CAP, v);

  const fills = (ctx.missing ?? []).filter((t) => providedTags.has(t));
  score += fills.length * 2;
  if (ctx.ownedCategories?.has(p.category)) score -= 1;

  for (const c of cautions) score -= ctx.penalties[c] ?? 0;

  const reasons = [...contributions.values()]
    .filter((r) => lookupIngredient(r.ingredient)!.weight >= 1) // 이유에는 기본 성분을 쓰지 않음
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map(({ ingredient, order, tags }) => ({ ingredient, order, tags }));

  return {
    product: toSummary(p),
    score: Math.round(score * 10) / 10,
    reasons,
    cautions: [...cautions],
    fills,
  };
}

function rank(list: Recommendation[]): Recommendation[] {
  return list
    .filter((r) => r.score > 0 && r.reasons.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, RESULT_LIMIT);
}

export function recommend(req: RecommendRequest): RecommendResponse {
  const concerns = req.concerns.filter((c) => c in CONCERN_TAGS);
  const skinType: SkinType = req.skinType;
  const shelf = resolveShelf(req.shelf ?? []);
  const shelfAnalysis = analyzeShelf(shelf, concerns);

  const weights = concernWeights(concerns);
  const penalties = SKIN_TYPE_PENALTY[skinType] ?? {};
  // 조합 선택으로 일부만 분석하더라도, 이미 가진 제품은 모두 추천에서 뺀다
  const ownedIds = new Set([...shelf.map((s) => s.id).filter(Boolean), ...(req.excludeIds ?? [])]);
  const candidates = approvedProducts.filter((p) => !ownedIds.has(p.id));

  // 탭 1: 내 화장대 보완 — 부족한 효과를 채우는 제품에 가산점, 이미 있는 카테고리는 감점
  const missing = shelf.length > 0 ? shelfAnalysis.missing : primaryTags(concerns);
  const ownedCategories = new Set(shelf.map((s) => s.category));
  const owned = rank(candidates.map((p) => scoreProduct(p, { weights, penalties, missing, ownedCategories })));

  // 탭 2: 고민별 — 고민 효과와 주의 성분만으로
  const concern = rank(candidates.map((p) => scoreProduct(p, { weights, penalties })));

  // 화면에 나오는 성분의 상세 설명을 함께 내려준다
  const shownIngredients = [
    ...[...owned, ...concern].flatMap((r) => r.reasons.map((x) => x.ingredient)),
    ...shelfAnalysis.overlaps.map((o) => o.ingredient),
  ];
  const shownCautions = new Set([
    ...[...owned, ...concern].flatMap((r) => r.cautions),
    ...shelfAnalysis.cautions.map((c) => c.tag),
  ]);
  const cautionDetails: RecommendResponse["cautionDetails"] = {};
  for (const tag of shownCautions) {
    const text = getCautionDetail(tag);
    if (text) cautionDetails[tag] = text;
  }

  return {
    shelf: shelfAnalysis,
    owned,
    concern,
    details: getIngredientDetails(shownIngredients),
    cautionDetails,
  };
}
