"use client";

/**
 * Mixpanel 래퍼.
 * NEXT_PUBLIC_MIXPANEL_TOKEN이 없으면 아무것도 보내지 않고, 개발 중에는 콘솔에만 찍는다.
 * 개인정보와 전성분 원문은 절대 보내지 않는다.
 */
import type { OverridedMixpanel } from "mixpanel-browser";

type Props = Record<string, string | number | boolean | string[] | null | undefined>;

export type EventName =
  | "landing_viewed"
  | "onboarding_started"
  | "skin_type_selected"
  | "concerns_selected"
  | "product_searched"
  | "product_not_found"
  | "product_added"
  | "product_removed"
  | "custom_product_started"
  | "custom_product_added"
  | "recommendation_viewed"
  | "recommendations_expanded"
  | "effect_profile_expanded"
  | "product_detail_clicked"
  | "onboarding_completed"
  | "shelf_completed"
  | "session_started"
  | "product_detail_viewed"
  | "oliveyoung_clicked"
  | "ingredient_detail_opened"
  | "combination_changed"
  | "feedback_rated"
  | "feedback_submitted"
  | "product_submitted";

const TOKEN = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;
// 기본: 찰떡 도메인의 /ctd 로 보내고, next.config.ts 가 믹스패널로 넘긴다 (광고 차단 우회).
// 광고 차단 목록이 '/track/?verbose=' 모양도 막아서 경로 이름도 바꾼다. next.config.ts 와 짝을 맞출 것.
// EU 프로젝트처럼 믹스패널 주소로 직접 보내야 하면 NEXT_PUBLIC_MIXPANEL_API_HOST 로 덮어쓴다(이때는 기본 경로 사용).
const API_HOST = process.env.NEXT_PUBLIC_MIXPANEL_API_HOST;
const API_ROUTES = { track: "e/", engage: "u/", groups: "g/", record: "r/", flags: "f/", settings: "s/" };

let client: Promise<OverridedMixpanel | null> | null = null;

function getClient(): Promise<OverridedMixpanel | null> {
  if (typeof window === "undefined" || !TOKEN) return Promise.resolve(null);
  if (!client) {
    client = import("mixpanel-browser")
      .then(({ default: mixpanel }) => {
        mixpanel.init(TOKEN, {
          track_pageview: "url-with-path",
          persistence: "localStorage",
          ...(API_HOST
            ? { api_host: API_HOST }
            : { api_host: `${window.location.origin}/ctd`, api_routes: API_ROUTES }),
        });
        return mixpanel;
      })
      .catch(() => null);
  }
  return client;
}

export function track(event: EventName, props: Props = {}) {
  touchVisit();
  if (!TOKEN) {
    if (process.env.NODE_ENV === "development") console.debug("[track]", event, props);
    return;
  }
  void getClient().then((mp) => mp?.track(event, props));
}

/** 모든 이벤트에 자동으로 붙는 속성 + 사용자 속성 */
export function setUserProps(props: Props) {
  void getClient().then((mp) => {
    if (!mp) return;
    mp.register(props);
    mp.people.set(props);
  });
}

/* ───────── 재방문 측정 ─────────
 * 30분 넘게 쉬었다가 다시 오면 새 방문으로 본다. 방문 횟수는 이 브라우저에만 저장한다(개인정보 없음).
 * 모든 이벤트에 visit_number, is_returning이 붙어서 '처음 온 사람 vs 다시 온 사람'으로 나눠 볼 수 있다.
 */
const VISIT_KEY = "chaltteok:visits";
const SESSION_GAP_MS = 30 * 60 * 1000;
interface VisitState {
  count: number;
  first: number;
  last: number;
}

function readVisit(): VisitState | null {
  try {
    const raw = localStorage.getItem(VISIT_KEY);
    return raw ? (JSON.parse(raw) as VisitState) : null;
  } catch {
    return null;
  }
}

function writeVisit(v: VisitState) {
  try {
    localStorage.setItem(VISIT_KEY, JSON.stringify(v));
  } catch {
    // 저장소를 못 쓰는 환경(시크릿 모드 등)에서는 재방문 측정만 건너뛴다
  }
}

function touchVisit() {
  if (typeof window === "undefined") return;
  const v = readVisit();
  if (v) writeVisit({ ...v, last: Date.now() });
}

/** 페이지를 열 때 한 번 부른다. 새 방문이면 session_started를 보낸다 */
export function startSession() {
  if (typeof window === "undefined") return;
  const now = Date.now();
  const prev = readVisit();
  const isNew = !prev || now - prev.last > SESSION_GAP_MS;
  const next: VisitState = prev
    ? { count: isNew ? prev.count + 1 : prev.count, first: prev.first, last: now }
    : { count: 1, first: now, last: now };
  writeVisit(next);

  const props = { visit_number: next.count, is_returning: next.count > 1 };
  void getClient().then((mp) => {
    if (!mp) return;
    mp.register(props);
    if (isNew) {
      mp.track("session_started", {
        ...props,
        days_since_first_visit: Math.floor((now - next.first) / 86_400_000),
      });
    }
  });
}
