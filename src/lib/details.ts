/**
 * 성분 상세 설명 (서버 전용)
 * 개별 설명 → 같은 계열 설명 → 성분 사전 메모 순서로 찾는다.
 */
import detailsJson from "@/data/ingredient_details.json";
import { lookupIngredient } from "./data";
import type { CautionTag, IngredientDetail } from "./types";

interface DetailsFile {
  ingredients: Record<string, Omit<IngredientDetail, "name" | "source">>;
  families: Array<{ patterns: string[] } & Omit<IngredientDetail, "name" | "source">>;
  cautions: Record<string, string>;
}

const details = detailsJson as unknown as DetailsFile;

export function getIngredientDetail(name: string): IngredientDetail | null {
  const own = details.ingredients[name];
  if (own) return { name, source: "ingredient", ...own };

  const family = details.families.find((f) => f.patterns.some((p) => name.includes(p)));
  if (family) {
    const { title, description, tip, caution } = family;
    return { name, source: "family", title, description, tip, caution };
  }

  const entry = lookupIngredient(name);
  if (entry?.note) {
    return { name, source: "dictionary", title: entry.note, description: null, tip: null, caution: null };
  }
  return null;
}

export function getCautionDetail(tag: CautionTag): string | null {
  return details.cautions[tag] ?? null;
}

/** 여러 성분의 설명을 한 번에 (응답 크기를 줄이려고 이름 중복 제거) */
export function getIngredientDetails(names: string[]): Record<string, IngredientDetail> {
  const out: Record<string, IngredientDetail> = {};
  for (const n of new Set(names)) {
    const d = getIngredientDetail(n);
    if (d) out[n] = d;
  }
  return out;
}
