/**
 * 고함량 성분 태그
 * 전성분 표기의 함량(%, ppm)을 먼저 보고, 없으면 제품명 표기(예: "나이아신아마이드 20%")를 본다.
 * 서버와 브라우저(직접 입력 미리보기) 양쪽에서 쓰므로 데이터 파일을 import 하지 않는다.
 */
import type { ProductIngredient } from "./types";

export interface HighlightRule {
  /** 태그에 보여줄 성분 이름 */
  label: string;
  /** 전성분에서 찾을 이름 (정리된 key 기준) */
  aliases: string[];
  /** 이 값(%) 이상이면 태그 */
  threshold: number;
  /** 제품명에서 찾을 표기 */
  nameAliases: string[];
  description: string;
}

export const HIGHLIGHT_RULES: HighlightRule[] = [
  {
    label: "나이아신아마이드",
    aliases: ["나이아신아마이드"],
    nameAliases: ["나이아신아마이드", "나이아신"],
    threshold: 5,
    description: "나이아신아마이드가 5% 이상 들어 있어요. 피지·모공·톤 케어 효과를 기대할 수 있지만, 처음엔 따끔거릴 수 있어요.",
  },
  {
    label: "판테놀",
    aliases: ["판테놀", "덱스판테놀", "디-판테놀", "D-판테놀"],
    nameAliases: ["덱스판테놀", "판테놀"],
    threshold: 5,
    description: "판테놀(덱스판테놀, 프로비타민 B5)이 5% 이상 들어 있어요. 진정과 피부 장벽 회복에 도움을 줘요.",
  },
];

export interface Highlight {
  label: string; // "나이아신아마이드"
  percent: number; // 10
  text: string; // "나이아신아마이드 10%"
  source: "label" | "name"; // 전성분 표기 / 제품명 표기
  description: string;
}

/** "(10%)", "(50,000ppm)", "(징크로서,1%)" → 퍼센트 숫자 */
export function parsePercent(text: string): number | null {
  const pct = /([\d][\d,]*(?:\.\d+)?)\s*%/.exec(text);
  if (pct) return Number(pct[1].replace(/,/g, ""));
  const ppm = /([\d][\d,]*(?:\.\d+)?)\s*ppm/i.exec(text);
  if (ppm) return Number(ppm[1].replace(/,/g, "")) / 10_000;
  return null;
}

function fromProductName(productName: string, rule: HighlightRule): number | null {
  for (const alias of rule.nameAliases) {
    const re = new RegExp(`${alias}\\s*([\\d]+(?:\\.\\d+)?)\\s*(?:%|퍼센트|프로)`);
    const m = re.exec(productName);
    if (m) return Number(m[1]);
  }
  return null;
}

function formatPercent(n: number): string {
  return Number.isInteger(n) ? `${n}%` : `${Math.round(n * 10) / 10}%`;
}

export function findHighlights(ingredients: ProductIngredient[], productName = ""): Highlight[] {
  const result: Highlight[] = [];
  for (const rule of HIGHLIGHT_RULES) {
    const ing = ingredients.find((i) => rule.aliases.includes(i.key));
    if (!ing) continue;
    // 전성분에 함량이 적혀 있으면 그 값을 믿는다 (제품명보다 우선)
    const parens = (ing.name.match(/\([^)]*\)/g) ?? []).join(" ");
    // 괄호 없이 붙은 함량도 읽는다: '판테놀50,000ppm'
    const tail = !parens && ing.name.startsWith(ing.key) ? ing.name.slice(ing.key.length) : "";
    const labelText = parens || tail;
    const labelValue = labelText ? parsePercent(labelText) : null;
    const value = labelValue ?? fromProductName(productName, rule);
    if (value === null || value < rule.threshold) continue;
    result.push({
      label: rule.label,
      percent: value,
      text: `${rule.label} ${formatPercent(value)}`,
      source: labelValue !== null ? "label" : "name",
      description: rule.description,
    });
  }
  return result;
}
