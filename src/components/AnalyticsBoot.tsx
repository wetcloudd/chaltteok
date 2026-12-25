"use client";

import { useEffect } from "react";
import { startSession } from "@/lib/analytics";

/** 페이지를 처음 열 때 방문(재방문 포함)을 기록한다. 화면에는 아무것도 그리지 않는다 */
export function AnalyticsBoot() {
  useEffect(() => {
    startSession();
  }, []);
  return null;
}
