import { recommend } from "@/lib/recommend";
import { CONCERNS, SKIN_TYPES } from "@/lib/constants";
import type { RecommendRequest } from "@/lib/types";

const MAX_SHELF = 50;

/** POST /api/recommend  { skinType, concerns, shelf } → 내 화장대 분석 + 탭별 추천 */
export async function POST(request: Request) {
  let body: RecommendRequest;
  try {
    body = (await request.json()) as RecommendRequest;
  } catch {
    return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const skinTypeOk = SKIN_TYPES.some((s) => s.value === body.skinType);
  const concerns = Array.isArray(body.concerns) ? body.concerns.filter((c) => CONCERNS.includes(c)) : [];
  if (!skinTypeOk || concerns.length === 0) {
    return Response.json({ error: "피부타입과 고민을 먼저 선택해 주세요." }, { status: 400 });
  }
  const shelf = Array.isArray(body.shelf) ? body.shelf.slice(0, MAX_SHELF) : [];
  const excludeIds = Array.isArray(body.excludeIds)
    ? body.excludeIds.filter((id): id is string => typeof id === "string").slice(0, MAX_SHELF)
    : [];

  return Response.json(recommend({ skinType: body.skinType, concerns, shelf, excludeIds }));
}
