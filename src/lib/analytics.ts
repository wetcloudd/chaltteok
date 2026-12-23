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
