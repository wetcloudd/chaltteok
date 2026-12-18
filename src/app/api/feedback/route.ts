import { appendToSheet, clean } from "@/lib/sheets";
import { CONCERNS, SKIN_TYPES } from "@/lib/constants";

/**
 * POST /api/feedback
 * { rating: "good" | "bad", review, contact, context: { tab, skinType, concerns, shelfCount, source } }
 * 구글 시트 "feedback"에 한 줄 추가. 시트가 연결돼 있지 않으면 stored: false를 돌려준다.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  // 봇이 채우는 숨은 칸이 채워져 있으면 저장하지 않고 성공처럼 응답
  if (clean(body.website, 100)) return Response.json({ ok: true, stored: false });

  const rating = body.rating === "good" || body.rating === "bad" ? body.rating : null;
  if (!rating) return Response.json({ error: "좋아요 또는 아쉬워요를 골라주세요." }, { status: 400 });

  const ctx = (typeof body.context === "object" && body.context !== null ? body.context : {}) as Record<string, unknown>;
  const skinType = SKIN_TYPES.some((s) => s.value === ctx.skinType) ? String(ctx.skinType) : "";
  const concerns = Array.isArray(ctx.concerns) ? ctx.concerns.filter((c) => CONCERNS.includes(c)).join(", ") : "";

  const stored = await appendToSheet("feedback", {
    rating: rating === "good" ? "좋아요" : "아쉬워요",
    review: clean(body.review, 1000),
    contact: clean(body.contact, 100),
    tab: clean(ctx.tab, 20),
    skin_type: skinType,
    concerns,
    shelf_count: typeof ctx.shelfCount === "number" ? ctx.shelfCount : "",
    source: clean(ctx.source, 50),
  });

  return Response.json({ ok: true, stored });
}
