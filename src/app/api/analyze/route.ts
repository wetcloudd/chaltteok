import { parseIngredients } from "@/lib/parse";
import { analyzeIngredients } from "@/lib/analyze";

const MAX_LENGTH = 10_000;

/**
 * POST /api/analyze  { raw: "정제수, 글리세린, ..." }
 * 직접 입력한 전성분을 정리하고 사전과 매칭한다. 원문은 저장하지 않는다.
 */
export async function POST(request: Request) {
  let raw = "";
  try {
    const body = (await request.json()) as { raw?: unknown };
    raw = typeof body.raw === "string" ? body.raw : "";
  } catch {
    return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }
  if (raw.length > MAX_LENGTH) {
    return Response.json({ error: "전성분이 너무 길어요. 한 제품의 전성분만 붙여넣어 주세요." }, { status: 413 });
  }

  const { ingredients, notes } = parseIngredients(raw);
  const analysis = analyzeIngredients(ingredients, notes);
  return Response.json({
    ...analysis,
    // 사전 항목 전체 대신 화면에 필요한 것만
    matched: analysis.matched.map(({ order, name, key, entry }) => ({
      order,
      name,
      key,
      effect_tags: entry.effect_tags,
      caution_tags: entry.caution_tags,
    })),
  });
}
