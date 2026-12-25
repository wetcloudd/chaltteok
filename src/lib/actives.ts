/**
 * 포인트 성분: 화장품 마케팅에서 잘 알려진 유효성분을 찾아 짧은 이름으로 보여준다.
 * (판테놀 5%처럼 함량을 알 수 있는 '고함량'은 concentration.ts가 따로 담당)
 *
 * 함량 표기가 없으면 "들어 있다"만 말할 수 있다. 몇 번째로 들어 있는지는 order로 함께 넘겨
 * 상세 페이지에서 확인할 수 있게 한다.
 */
import type { Active, ProductIngredient } from "./types";

interface Rule {
  label: string | ((n: number) => string); // n: 해당하는 성분 개수
  match: (key: string) => boolean;
  /** 이 조건을 만족해야 붙인다 (예: 세콜지는 세 가지가 다 있어야) */
  require?: (keys: string[]) => boolean;
  description: string | ((n: number) => string);
  /** 같은 그룹 중 하나만 붙인다. 앞 규칙이 붙으면 뒤 규칙은 건너뜀 */
  group?: string;
}

const has = (pattern: RegExp) => (key: string) => pattern.test(key);

const CERAMIDE = /세라마이드/;
const FATTY_ACID = /^(팔미틱|스테아릭|리놀레익|올레익|미리스틱|라우릭|베헤닉|아라키딕)애씨드$/;
const HYALURONIC = /하이알루/;
const PEPTIDE = /펩타이드/;
const EGF = /(^|에스에이치-)올리고펩타이드-1$/;

const RULES: Rule[] = [
  {
    label: "PDRN",
    match: has(/디엔에이/),
    description: "연어 유래 DNA 성분으로, 지친 피부 컨디션을 탄탄하게 가꾸는 데 쓰여요.",
  },
  {
    label: "세콜지",
    group: "ceramide",
    match: (k) => CERAMIDE.test(k) || k === "콜레스테롤" || FATTY_ACID.test(k),
    require: (keys) => keys.some((k) => CERAMIDE.test(k)) && keys.includes("콜레스테롤") && keys.some((k) => FATTY_ACID.test(k)),
    description: "세라마이드·콜레스테롤·지방산을 함께 담은 조합이에요. 피부 장벽을 이루는 지질과 닮아 장벽 케어에 도움을 줘요.",
  },
  {
    label: "세라마이드",
    group: "ceramide",
    match: has(CERAMIDE),
    description: "피부 장벽을 이루는 지질 성분이에요. 수분이 빠져나가지 않게 장벽을 채워줘요.",
  },
  {
    label: (n) => (n >= 3 ? `${n}중 히알루론산` : "히알루론산"),
    match: has(HYALURONIC),
    description: (n) =>
      n >= 3
        ? `분자 크기가 다른 히알루론산 ${n}가지(저·중·고분자)가 피부 겉과 속에 수분을 채워줘요.`
        : "수분을 끌어당겨 피부를 촉촉하게 채워주는 보습 성분이에요.",
  },
  {
    label: "EGF",
    match: has(EGF),
    description: "피부 컨디션을 가꾸는 데 쓰이는 펩타이드 성분이에요. 거칠어진 피부 결 케어에 많이 쓰여요.",
  },
  {
    label: (n) => (n >= 3 ? `${n}중 펩타이드` : "펩타이드"),
    match: (k) => PEPTIDE.test(k) && !EGF.test(k),
    description: (n) =>
      n >= 3 ? `펩타이드 ${n}가지가 탄력과 피부 결 케어에 도움을 줘요.` : "탄력과 피부 결 케어에 쓰이는 펩타이드 성분이에요.",
  },
  {
    label: "레티놀",
    group: "retinoid",
    match: has(/^레티놀$|^레티날$/),
    description: "주름·탄력 케어에 대표적인 비타민 A 성분이에요. 처음엔 저녁에 소량부터 써 보세요.",
  },
  {
    label: "레티노이드",
    group: "retinoid",
    match: has(/레티노에이트|레티닐/),
    description: "레티놀과 같은 비타민 A 계열 성분이에요. 탄력 케어에 쓰여요.",
  },
  {
    label: "바쿠치올",
    match: has(/^바쿠치올$/),
    description: "식물 유래 성분으로, 레티놀처럼 탄력 케어에 쓰이면서 비교적 순한 편이에요.",
  },
  {
    label: "트라넥삼산",
    match: has(/트라넥사/),
    description: "기미·잡티처럼 칙칙해 보이는 피부 톤 케어에 많이 쓰이는 성분이에요.",
  },
  {
    label: "글루타치온",
    match: has(/글루타[치티]온/),
    description: "맑은 피부 톤을 가꾸는 데 쓰이는 항산화 성분이에요.",
  },
  {
    label: "비타민C",
    match: has(/아스코[빅빌르]|아스코빌/),
    description: "칙칙한 톤을 밝히고 외부 자극으로부터 피부를 지키는 항산화 성분이에요.",
  },
  {
    label: "알부틴",
    match: has(/알부틴/),
    description: "피부 톤을 밝게 가꾸는 미백 기능성 성분이에요.",
  },
  {
    label: "나이아신아마이드",
    match: has(/^나이아신아마이드$/),
    description: "톤 케어와 피지 조절, 장벽 케어까지 두루 쓰이는 비타민 B3 성분이에요.",
  },
  {
    label: "병풀(시카)",
    match: has(/병풀|마데카|아시아티/),
    description: "예민해진 피부를 진정시키는 대표 성분이에요. 마데카소사이드도 병풀에서 나와요.",
  },
  {
    label: "어성초",
    match: has(/약모밀/),
    description: "약모밀이라고도 불러요. 트러블 피부를 진정시키는 데 많이 쓰여요.",
  },
  {
    label: "BHA",
    match: has(/살리실릭애씨드$/),
    description: "모공 속 피지와 각질을 정리하는 성분이에요. 지성·트러블 피부에 많이 쓰여요.",
  },
  {
    label: "판테놀",
    match: has(/^판테놀$/),
    description: "비타민 B5 성분으로, 피부를 진정시키고 장벽 회복을 돕는 보습 성분이에요.",
  },
  {
    label: "유산균",
    match: has(/비피다|락토바실러스.*(용해물|여과물)/),
    description: "유산균 발효 성분이에요. 피부 장벽과 보습 케어에 쓰여요.",
  },
  {
    label: "콜라겐",
    match: has(/콜라겐/),
    description: "피부 표면에 수분막을 만들어 촉촉하고 탄탄한 느낌을 줘요.",
  },
  {
    label: "아데노신",
    match: has(/^아데노신$/),
    description: "식약처에 등록된 주름 개선 기능성 원료예요.",
  },
  {
    label: "프로폴리스",
    match: has(/프로폴리스/),
    description: "꿀벌이 만든 성분으로, 영양과 진정 케어에 쓰여요.",
  },
];

/** 이 제품에 들어 있는 포인트 성분 (앞 순서대로) */
export function findActives(ingredients: ProductIngredient[]): Active[] {
  const keys = ingredients.map((i) => i.key);
  const usedGroups = new Set<string>();
  const found: Active[] = [];

  for (const rule of RULES) {
    if (rule.group && usedGroups.has(rule.group)) continue;
    if (rule.require && !rule.require(keys)) continue;
    const hits = ingredients.filter((i) => rule.match(i.key));
    if (hits.length === 0) continue;
    const n = new Set(hits.map((h) => h.key)).size;
    const label = typeof rule.label === "function" ? rule.label(n) : rule.label;
    const description = typeof rule.description === "function" ? rule.description(n) : rule.description;
    found.push({ label, order: Math.min(...hits.map((h) => h.order)), description, keys: [...new Set(hits.map((h) => h.key))] });
    if (rule.group) usedGroups.add(rule.group);
  }
  return found.sort((a, b) => a.order - b.order);
}

/** 성분 이름 → 알려진 짧은 이름 (예: 소듐디엔에이 → PDRN). 없으면 원래 이름 */
export function activeName(key: string, actives: Active[]): string {
  return actives.find((a) => a.keys.includes(key))?.label ?? key;
}
