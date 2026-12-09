import type { NextRequest } from "next/server";
import { searchProducts } from "@/lib/data";

/** GET /api/products?q=토리든 → 제품명 자동완성 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 50);
  return Response.json({ results: searchProducts(q) });
}
