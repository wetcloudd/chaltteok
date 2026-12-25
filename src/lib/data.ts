/**
 * 서버 전용 데이터 접근.
 * JSON은 Route Handler와 Server Component에서만 import 해서 브라우저 번들에 들어가지 않게 한다.
 */
import productsJson from "@/data/products.json";
import ingredientsJson from "@/data/ingredients.json";
import { findHighlights } from "./concentration";
import { findActives } from "./actives";
import type { DictEntry, Product, ProductSummary } from "./types";

export const products = productsJson as Product[];
export const dictionary = ingredientsJson as DictEntry[];

const productMap = new Map(products.map((p) => [p.id, p]));
const dictMap = new Map(dictionary.map((d) => [d.name, d]));

/** 성분 입력이 끝난 제품만 추천 후보로 쓴다 */
export const approvedProducts = products.filter((p) => p.status === "approved" && p.ingredients.length > 0);

export function getProduct(id: string): Product | undefined {
  return productMap.get(id);
}

export function lookupIngredient(key: string): DictEntry | undefined {
  return dictMap.get(key);
}

export function toSummary(p: Product): ProductSummary {
  const highlights = findHighlights(p.ingredients, p.name);
  const highlighted = new Set(highlights.map((h) => h.label));
  return {
    id: p.id,
    brand: p.brand,
    name: p.name,
    category: p.category,
    imageUrl: p.image_url ?? null,
    highlights,
    // 고함량으로 이미 보여주는 성분(판테놀 5% 등)은 포인트 성분에서 뺀다
    actives: findActives(p.ingredients).filter((a) => !highlighted.has(a.label)),
  };
}

/** 공백·대소문자 무시하고 브랜드+제품명에서 검색 */
export function searchProducts(query: string, limit = 8): ProductSummary[] {
  const q = normalize(query);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);
  return products
    .map((p) => {
      const hay = normalize(`${p.brand} ${p.name}`);
      const compactHay = hay.replace(/ /g, "");
      const allMatch = tokens.every((t) => hay.includes(t) || compactHay.includes(t));
      if (!allMatch) return null;
      const score = (compactHay.startsWith(q.replace(/ /g, "")) ? 2 : 0) + (p.name.includes(query.trim()) ? 1 : 0);
      return { p, score };
    })
    .filter((x): x is { p: Product; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ p }) => toSummary(p));
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}
