/**
 * 전성분 원문 → 성분 배열
 * scripts/build_products.py 와 같은 규칙을 쓴다. 한쪽을 바꾸면 다른 쪽도 같이 바꿀 것.
 */
import type { ProductIngredient } from "./types";

/** 전성분 맨 앞에 붙은 구성품 이름·안내 문구 (본품 성분은 그 뒤부터 시작) */
const LEADING_LABELS: RegExp[] = [
  /^\s*\[[^\]]{1,60}\]\s*/, // [토너] 정제수 / [보습올인원] 정제수
  /^\s*\(\d제\)\s*/, // (1제) 정제수
  /^\s*\d\)\s*\d제\([^)]*\)\s*/, // 1) 1제(내상) 정제수
  /^\s*\*[^,]{5,90}?함유\s*(?=정제수)/, // *7 Cera Complex ... 복합체 함유정제수
  /^[^,]{0,60}?\[전성분\]\s*/, // 본품ㅣ설화수 ... [전성분] 정제수
  /^[^,]{0,60}?전성분\s*:\s*/, // 모이스춰 써지 ... 전성분 :정제수
  /^\s*[*●]\s*[^,:]{1,40}?:\s*/, // * 에스네이처 아쿠아 스쿠알란 세럼 : 정제수
  /^\s*-\s*[^,]{1,40}?\([^)]*ml[^)]*\)\s*/i, // - 마데카크림 타임리버스(50ml, 15ml) 정제수
];

/** 기획 세트에 함께 붙은 다른 구성품 성분의 시작 표시 */
const SET_MARKERS: RegExp[] = [
  /\s\(\d제\)/, // (2제) 정제수
  /\d\)\s*\d제\(/, // 2) 2제(외상) 정제수
  /\s-\s*[가-힣][^,]{0,30}\(\d+\s*ml/, // - 마데카 크림(15ml) 정제수
  /\s\[[^\]]{1,40}\]/, // [세럼], [토너], [증정-...]
  /(?<=[가-힣A-Za-z0-9)])\[[^\]]{2,40}\]/, // 하이알루로닉애씨드[토너]정제수 (붙어 있는 경우)
  /\s●/, // ● 인텐시브 크림 :
  /\s\*?\s*[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ]{0,30}\s?:\s?/, // 세럼 : / 에스네이처 아쿠아 스쿠알란 수분크림 :
  /\s*증정품\s*\d*\s*:/, // 증정품1: 설화수 윤조에센스
  /\s-\s+[가-힣][^,]{0,20}(?:마스크|크림|세럼|토너|패드|앰플)/, // -  더마 마스크 정제수
  /\s\*(?:젤크림|크림|세럼|토너|마스크|패드)\s/, // *젤크림 정제수
  /\s-\s*(?:마스크|크림|세럼|토너|패드|앰플)\s/, // - 마스크 정제수
];

/** 성분이 아닌 설명·주석 */
const FOOTNOTES: RegExp[] = [
  /\s\*\s*레티놀 함량.*$/,
  /\*\s*\d+X\s.*$/,
  /\(순수레티놀[^)]*\)/g,
  /\s히아루론산 총량.*$/,
  /\s\*CeraACT.*$/,
  /\(\*[^)]*\)/g,
  /\s\(BI [^)]*\)/g,
  /\s\*[^,*]*™\s*$/,
  /\*\s*PDRN\s*:[^,]*$/,
  /\s\*[가-힣 ]{1,20}성분\([^)]*\)\s*$/, // *세라마이드 성분(30,250ppb)
  /\s\*[^,*]{2,40}\d[\d,.]*\s*ppm\s*$/, // *7 세라 콤플렉스 11,000 ppm
  /\*+\s*표시\s*:.*$/, // 리날룰*표시: belif original formula ...
  /※.*$/, // 리모넨※ ※ 식물유래 에센셜오일 ...
  /\.{2,}\d*\s*$/, // 판매처에서 잘린 끝부분 '...1'
];

/** 오타·줄바꿈으로 깨진 성분명 교정 */
const ALIASES: Record<string, string> = {
  "1,2-산다이올": "1,2-헥산다이올",
  "1,2헥산다이올": "1,2-헥산다이올",
  하이드콜라이즈드하이알루로닉애씨드: "하이드롤라이즈드하이알루로닉애씨드",
  폴리글리세릴6라우레이트: "폴리글리세릴-6라우레이트",
  트레할로스: "트레할로오스",
  자이리톨: "자일리톨",
  리솔레시틴: "라이소레시틴",
  하이드록시에틸셀롤로오스: "하이드록시에틸셀룰로오스",
  다이카프릴릴에테르: "다이카프릴릴에터",
  토코페롤10: "토코페롤",
  // 영문 표기로 붙여넣는 경우 자주 나오는 것
  water: "정제수",
  aqua: "정제수",
  glycerin: "글리세린",
  niacinamide: "나이아신아마이드",
};

export interface ParseResult {
  ingredients: ProductIngredient[];
  notes: string[];
}

/** 세트 상품이면 첫 번째(본품) 성분만 남긴다 */
function mainProductPart(raw: string): { text: string; cutLabel: string | null } {
  let text = raw.trim().replace(/^"+|"+$/g, "").trim();
  for (const label of LEADING_LABELS) text = text.replace(label, "");
  let cutAt = text.length;
  let cutLabel: string | null = null;
  for (const pattern of SET_MARKERS) {
    const m = pattern.exec(text);
    if (m && m.index < cutAt) {
      cutAt = m.index;
      cutLabel = m[0].trim();
    }
  }
  return { text: text.slice(0, cutAt), cutLabel };
}

function removeFootnotes(text: string): string {
  return FOOTNOTES.reduce((acc, pattern) => acc.replace(pattern, ""), text);
}

function countSeparatorCommas(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== ",") continue;
    const prev = text[i - 1] ?? "";
    const next = text[i + 1] ?? "";
    if (/\d/.test(prev) && /\d/.test(next)) continue;
    count++;
  }
  return count;
}

function isSpaceSeparated(text: string): boolean {
  return countSeparatorCommas(text) < 3 && text.trim().split(/\s+/).length > 5;
}

/**
 * 쉼표로 나누되, 괄호 안의 쉼표와
 * '1,2-헥산다이올'(위치 번호), '1,000'(천 단위)의 쉼표는 나누지 않는다.
 */
export function splitIngredients(raw: string): string[] {
  const text = raw.replace(/[\r\n]/g, ",").replace(/[，、]/g, ",");
  const parts: string[] = [];
  let buf = "";
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ("([{（".includes(ch)) depth++;
    else if (")]}）".includes(ch)) depth = Math.max(0, depth - 1);

    if (ch === "," && depth === 0) {
      const soFar = buf.trim();
      const rest = text.slice(i + 1, i + 5);
      const isLocant = /^\d+(,\d+)*$/.test(soFar) && /^\s?\d/.test(rest); // '1, 2-헥산다이올'도
      const isThousands = /\d$/.test(soFar) && /^\d{3}(?!\d)/.test(rest);
      if (isLocant || isThousands) {
        buf += ch;
        continue;
      }
      parts.push(buf);
      buf = "";
    } else {
      buf += ch;
    }
  }
  parts.push(buf);
  return parts;
}

export function cleanIngredient(name: string): string {
  let s = name.trim();
  s = s.replace(/（/g, "(").replace(/）/g, ")");
  s = s.replace(/\s+/g, " ");
  s = s.replace(/\s*\(\s*/g, "(").replace(/\s*\)/g, ")");
  s = s.replace(/^\[?\+\/-\]?\s*/, "");
  s = s.replace(/\*/g, "").replace(/^[\s.·"]+|[\s.·"]+$/g, "");
  s = s.replace(/ /g, "");
  s = s.replace(/폴리그리세릴/g, "폴리글리세릴").replace(/카프릴릴\/카프릭트라이/g, "카프릴릭/카프릭트라이");
  return ALIASES[s.toLowerCase()] ?? ALIASES[s] ?? s;
}

/** 같은 성분의 다른 표기 → 사전에 있는 이름 (표시 이름은 그대로 둔다) */
const KEY_ALIASES: Record<string, string> = {
  덱스판테놀: "판테놀",
  "디-판테놀": "판테놀",
  "D-판테놀": "판테놀",
};

/** 괄호 속 함량만 뗀 매칭용 이름. '하이드로제네이티드폴리(C6-14올레핀)'은 그대로 둔다 */
export function baseName(name: string): string {
  const base = name
    .replace(/\([^)]*(?:ppm|ppb|%|IU|징크로서)[^)]*\)/gi, "")
    .replace(/\d[\d,.]*(?:ppm|ppb|%)$/i, "") // '판테놀50,000ppm' → '판테놀'
    .trim();
  return KEY_ALIASES[base] ?? base;
}

export function parseIngredients(raw: string): ParseResult {
  const notes: string[] = [];
  if (!raw.trim()) return { ingredients: [], notes };

  const { text, cutLabel } = mainProductPart(raw);
  if (cutLabel) notes.push(`'${cutLabel}' 뒤의 다른 구성품 성분은 제외했어요`);

  const mainText = removeFootnotes(text);
  let pieces: string[];
  if (isSpaceSeparated(mainText)) {
    notes.push("쉼표가 없어서 띄어쓰기 기준으로 나눴어요");
    pieces = mainText.trim().split(/\s+/);
  } else {
    pieces = splitIngredients(mainText);
  }

  const ingredients: ProductIngredient[] = [];
  for (const piece of pieces) {
    const name = cleanIngredient(piece);
    if (!name) continue;
    ingredients.push({ order: ingredients.length + 1, name, key: baseName(name) });
  }
  return { ingredients, notes };
}
