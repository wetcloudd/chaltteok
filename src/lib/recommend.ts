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
import { activeName } from "./actives";
import { josa } from "./format";
import type {
  CautionTag,
  Category,
  Concern,
  EffectTag,
  Product,
  ProductIngredient,
  ProductPoint,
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
    point: null, // 목록이 정해진 뒤 withPoints에서 채운다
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

/** 효과 태그 → 설명 문장에 쓰는 말 (치료·개선 같은 의약품 표현은 쓰지 않는다) */
const TAG_NOUN: Record<EffectTag, string> = {
  보습: "수분 보충",
  장벽: "장벽 케어",
  진정: "피부 진정",
  "미백·잡티": "톤·잡티 케어",
  "주름·탄력": "탄력 케어",
  "피지·모공": "피지·모공 케어",
  트러블: "트러블 케어",
  각질: "각질 케어",
  항산화: "항산화",
};

/** 효과 태그 → 결과 카드 성분 옆에 붙는 한 줄. 같은 효과가 겹치면 다음 표현을 쓴다 */
const TAG_BENEFIT: Record<EffectTag, string[]> = {
  보습: ["속건조를 촉촉하게 채워줘요", "수분이 날아가지 않게 붙잡아줘요", "건조해서 당기는 피부를 촉촉하게 해줘요"],
  장벽: ["피부 장벽을 튼튼하게 받쳐줘요", "무너진 장벽을 채워 피부를 단단하게 해줘요", "외부 자극에 덜 흔들리는 피부로 가꿔줘요"],
  진정: ["예민해진 피부를 편안하게 진정시켜줘요", "붉어지고 달아오른 피부를 가라앉혀줘요", "자극받은 피부를 차분하게 달래줘요"],
  "미백·잡티": ["칙칙한 톤을 맑게 가꿔줘요", "잡티가 덜 보이도록 톤을 정돈해줘요", "환하고 고른 피부 톤을 도와줘요"],
  "주름·탄력": ["탄력 있는 피부로 가꿔줘요", "잔주름이 덜 보이게 피부를 탄탄하게 해줘요", "처진 느낌 없이 쫀쫀하게 가꿔줘요"],
  "피지·모공": ["피지와 모공을 깔끔하게 정돈해줘요", "번들거림을 줄여 모공을 덜 보이게 해줘요", "모공 속 피지를 깔끔하게 관리해줘요"],
  트러블: ["올라온 트러블을 가라앉혀줘요", "트러블이 덜 올라오게 피부를 정돈해줘요", "트러블 자국까지 차분하게 관리해줘요"],
  각질: ["묵은 각질을 부드럽게 정리해줘요", "거칠어진 피부 결을 매끈하게 해줘요", "다음 단계 흡수를 돕도록 결을 정돈해줘요"],
  항산화: ["외부 자극으로부터 피부를 지켜줘요", "자외선·미세먼지에 지친 피부를 보호해줘요", "피부가 쉽게 칙칙해지지 않게 지켜줘요"],
};

/**
 * 추천 이유 성분마다 '왜 나한테 좋은지' 한 줄.
 * 같은 제품 안에서 문장이 겹치지 않게: 고를 효과가 적은 성분부터 내 고민의 주 효과를 배정하고,
 * 같은 효과가 또 나오면 다음 표현을 쓴다.
 */
function withWhy(reasons: Reason[], weights: Map<EffectTag, number>): Reason[] {
  const usedTags = new Set<EffectTag>();
  const tagUses = new Map<EffectTag, number>();
  const whyByIngredient = new Map<string, string>();
  const order = [...reasons].sort((a, b) => a.tags.length - b.tags.length);
  for (const r of order) {
    const ranked = [...r.tags].sort((a, b) => (weights.get(b) ?? 0) - (weights.get(a) ?? 0));
    const tag = ranked.find((t) => !usedTags.has(t)) ?? ranked[0];
    if (!tag) continue;
    usedTags.add(tag);
    const n = tagUses.get(tag) ?? 0;
    tagUses.set(tag, n + 1);
    const phrases = TAG_BENEFIT[tag];
    whyByIngredient.set(r.ingredient, phrases[n % phrases.length]);
  }
  return reasons.map((r) => ({ ...r, why: whyByIngredient.get(r.ingredient) }));
}

function effectPhrase(tags: EffectTag[]): string {
  const nouns = [...new Set(tags)].slice(0, 2).map((t) => TAG_NOUN[t]);
  return nouns.length === 2 ? `${nouns[0]}${josa(nouns[0], "과", "와")} ${nouns[1]}` : nouns[0];
}

/** 성분 효과와 가장 잘 맞는 내 고민 이름 */
function concernFor(tags: EffectTag[], concerns: Concern[]): Concern {
  const primary = concerns.find((c) => CONCERN_TAGS[c]?.some((x) => x.weight >= 1 && tags.includes(x.tag)));
  return primary ?? concerns.find((c) => CONCERN_TAGS[c]?.some((x) => tags.includes(x.tag))) ?? concerns[0];
}

/**
 * '이 제품만의 포인트': 같은 추천 목록의 다른 제품과 비교한 차이 + 그 성분이 내 고민에 왜 맞는지를
 * 두 문장 이내로 설명한다.
 * 차이 우선순위: 유일한 고함량 → 다른 추천엔 없는 포인트 성분(PDRN 등) → 다른 추천엔 없는 효과 성분
 *              → 같은 성분을 가장 앞쪽에 담음 → 고함량 → (차이 없음: 가장 강한 추천 이유로 설명)
 */
function withPoints(
  list: Recommendation[],
  weights: Map<EffectTag, number>,
  concerns: Concern[],
  withShelf: boolean,
): Recommendation[] {
  type Core = { key: string; name: string; order: number; tags: EffectTag[]; relevant: boolean };
  const relevantTags = (tags: EffectTag[]) => tags.filter((t) => weights.has(t));

  const coresOf = (id: string): Core[] => {
    const p = getProduct(id);
    if (!p) return [];
    const seen = new Set<string>();
    const cores: Core[] = [];
    for (const ing of p.ingredients) {
      const entry = lookupIngredient(ing.key);
      if (!entry || entry.weight < 1 || seen.has(entry.name) || entry.effect_tags.length === 0) continue;
      seen.add(entry.name);
      const focus = relevantTags(entry.effect_tags);
      cores.push({ key: ing.key, name: entry.name, order: ing.order, tags: focus.length > 0 ? focus : entry.effect_tags, relevant: focus.length > 0 });
    }
    return cores;
  };
  /** 포인트 성분(또는 고함량 성분)이 가진 내 고민 관련 효과 */
  const tagsOfKeys = (keys: string[]) => relevantTags(keys.flatMap((k) => lookupIngredient(k)?.effect_tags ?? []));

  const cores = list.map((r) => coresOf(r.product.id));
  const count = <T,>(items: T[][]) => {
    const m = new Map<T, number>();
    items.forEach((xs) => new Set(xs).forEach((x) => m.set(x, (m.get(x) ?? 0) + 1)));
    return m;
  };
  const highlightCount = count(list.map((r) => r.product.highlights.map((h) => h.label)));
  const activeCount = count(list.map((r) => r.product.actives.map((a) => a.label.replace(/^\d+중 /, ""))));
  const holders = new Map<string, number[]>(); // 성분 → 그 성분이 든 제품들의 순번
  cores.forEach((cs) => cs.forEach((c) => holders.set(c.name, [...(holders.get(c.name) ?? []), c.order])));

  return list.map((r, i) => {
    const mine = cores[i];
    const actives = r.product.actives;
    // 짧은 이름(유산균, 병풀 등)은 여러 성분을 묶은 이름이라, '다른 추천엔 없는'을 말할 때는
    // 그 짧은 이름도 이 제품에만 있을 때만 쓴다. 아니면 원래 성분 이름을 쓴다
    const shortName = (key: string) => {
      const label = activeName(key, actives);
      return label === key ? null : label;
    };
    const withShort = (key: string, name: string) => {
      const label = shortName(key);
      // '5중 히알루론산'처럼 묶음 이름이거나, 이미 이름에 들어 있는 말(병풀오일 ↔ 병풀)은 덧붙이지 않는다
      const root = label?.replace(/\(.*\)/, "");
      return label && !/중 /.test(label) && !label.includes("(") && root && !name.includes(root) ? `${name}(${label})` : name;
    };
    const uniqueName = (key: string, fallback: string) => {
      const label = shortName(key);
      return label && activeCount.get(label.replace(/^\d+중 /, "")) === 1 ? label : withShort(key, fallback);
    };
    const nameOf = (key: string, fallback: string) => shortName(key) ?? fallback;

    let kind: ProductPoint["kind"] = "main";
    let fact = "";
    // name: 처음 소개할 때 이름, short: 설명 문장에서 다시 부를 때 이름
    let lead: { name: string; short?: string; tags: EffectTag[] } | null = null;

    const soloHighlight = r.product.highlights.find((h) => highlightCount.get(h.label) === 1);
    const soloActive = actives.find((a) => activeCount.get(a.label.replace(/^\d+중 /, "")) === 1 && tagsOfKeys(a.keys).length > 0);
    const uniques = mine.filter((c) => c.order <= 20 && holders.get(c.name)!.length === 1).sort((a, b) => a.order - b.order);
    const uniqueRelevant = uniques.find((c) => c.relevant);
    const front = mine
      .filter((c) => c.relevant && c.order <= 10)
      .filter((c) => {
        const orders = holders.get(c.name)!;
        return orders.length >= 2 && Math.min(...orders) === c.order && orders.filter((o) => o === c.order).length === 1;
      })
      .sort((a, b) => a.order - b.order)[0];
    const highlight = r.product.highlights[0];
    const pct = (h: { label: string; text: string }) => h.text.replace(h.label, "").trim();

    if (soloHighlight) {
      kind = "highlight";
      fact = `추천 중 유일하게 ${soloHighlight.label}${josa(soloHighlight.label, "을", "를")} ${pct(soloHighlight)} 이상 담았어요.`;
      lead = { name: soloHighlight.label, tags: tagsOfKeys([soloHighlight.label]) };
    } else if (soloActive) {
      kind = "unique";
      fact = `다른 추천엔 없는 ${soloActive.label}${josa(soloActive.label, "이", "가")} 들어 있어요.`;
      lead = { name: soloActive.label, tags: tagsOfKeys(soloActive.keys) };
    } else if (uniqueRelevant) {
      kind = "unique";
      const name = uniqueName(uniqueRelevant.key, uniqueRelevant.name);
      fact = `다른 추천엔 없는 ${name}${josa(name, "이", "가")} 들어 있어요.`;
      lead = { name, short: shortName(uniqueRelevant.key) ?? undefined, tags: uniqueRelevant.tags };
    } else if (front) {
      kind = "front";
      const name = withShort(front.key, front.name);
      fact = `추천 제품 중 ${name}${josa(name, "을", "를")} 가장 앞쪽에 담았어요.`;
      lead = { name, short: shortName(front.key) ?? undefined, tags: front.tags };
    } else if (highlight) {
      kind = "highlight";
      fact = `${highlight.label}${josa(highlight.label, "을", "를")} ${pct(highlight)} 이상 담았어요.`;
      lead = { name: highlight.label, tags: tagsOfKeys([highlight.label]) };
    } else if (uniques[0]) {
      kind = "unique";
      const u = uniques[0];
      const name = uniqueName(u.key, u.name);
      fact = `다른 추천엔 없는 ${u.tags[0]} 성분 ${name}도 들어 있어요.`;
    }

    // 설명의 주인공: 차이를 만든 성분, 없으면 가장 강한 추천 이유
    if (!lead || lead.tags.length === 0) {
      const top = r.reasons[0];
      if (top) {
        const key = getProduct(r.product.id)?.ingredients.find((x) => lookupIngredient(x.key)?.name === top.ingredient)?.key;
        lead = { name: key ? nameOf(key, top.ingredient) : top.ingredient, tags: top.tags };
      }
    }
    if (!lead) return { ...r, reasons: withWhy(r.reasons, weights), point: null };

    const concern = concernFor(lead.tags, concerns);
    const newFills = withShelf ? r.fills.filter((t) => !lead!.tags.includes(t)) : [];
    const ending = newFills.length > 0
      ? `${concern} 고민에 잘 맞고, 내 화장대에 부족한 ${newFills.join("·")} 효과도 채워줘요.`
      : `${concern} 고민에 잘 맞아요.`;
    const called = fact && lead.short ? lead.short : lead.name;
    const explain = `${called}${josa(called, "은", "는")} ${effectPhrase(lead.tags)}에 도움을 줘서 ${ending}`;

    return {
      ...r,
      reasons: withWhy(r.reasons, weights),
      point: { kind, text: fact ? `${fact} ${explain}` : explain, ingredient: lead.short ?? lead.name },
    };
  });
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
  const owned = withPoints(
    rank(candidates.map((p) => scoreProduct(p, { weights, penalties, missing, ownedCategories }))),
    weights,
    concerns,
    shelf.length > 0,
  );

  // 탭 2: 고민별 — 고민 효과와 주의 성분만으로
  const concern = withPoints(rank(candidates.map((p) => scoreProduct(p, { weights, penalties }))), weights, concerns, false);

  // 화면에 나오는 성분의 상세 설명을 함께 내려준다
  const shownIngredients = [
    ...[...owned, ...concern].flatMap((r) => r.reasons.map((x) => x.ingredient)),
    ...[...owned, ...concern].flatMap((r) => (r.point?.ingredient ? [r.point.ingredient] : [])),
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
