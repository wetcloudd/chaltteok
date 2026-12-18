import { appendToSheet, clean } from "@/lib/sheets";
import { analyzeIngredients } from "@/lib/analyze";
import { findHighlights } from "@/lib/concentration";
import { CUSTOM_CATEGORIES } from "@/lib/constants";
import { searchProducts } from "@/lib/data";
import { parseIngredients } from "@/lib/parse";
import type { Category } from "@/lib/types";

const MAX_RAW = 10_000;

/**
 * POST /api/submissions  { name, brand, category, ingredientsRaw }
 * 사용자가 직접 입력한 제품을 운영자 구글 시트 "submissions"에 '검수 대기'로 쌓는다.
 * 앱 DB(products.json)에는 바로 들어가지 않고, 운영자가 검수한 뒤 반영한다.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const name = clean(body.name, 60);
  const brand = clean(body.brand, 30);
  const category = CUSTOM_CATEGORIES.includes(body.category as Category) ? (body.category as Category) : null;
  const raw = clean(body.ingredientsRaw, MAX_RAW);
  if (!name || !category || !raw) {
    return Response.json({ error: "제품명, 카테고리, 전성분이 필요해요." }, { status: 400 });
  }

  // 서버에서 다시 정리해서 검수할 때 참고할 정보를 함께 남긴다
  const { ingredients, notes } = parseIngredients(raw);
  if (ingredients.length < 3) return Response.json({ error: "성분을 3개 이상 인식하지 못했어요." }, { status: 400 });
  const analysis = analyzeIngredients(ingredients);
  const similar = searchProducts(`${brand} ${name}`.trim(), 3).map((p) => `${p.name} (${p.id})`);

  const stored = await appendToSheet("submissions", {
    status: "검수 대기",
    name,
    brand,
    category,
    ingredient_count: ingredients.length,
    matched_count: analysis.matched.length,
    effect_tags: analysis.effectTags.join(", "),
    caution_tags: analysis.cautionTags.join(", "),
    highlights: findHighlights(ingredients, name)
      .map((h) => h.text)
      .join(", "),
    parse_notes: notes.join(" / "),
    similar_in_db: similar.join(" | "), // 이미 DB에 비슷한 제품이 있으면 중복일 수 있음
    ingredients_clean: ingredients.map((i) => i.name).join(", "),
    ingredients_raw: raw,
  });

  return Response.json({ ok: true, stored });
}
