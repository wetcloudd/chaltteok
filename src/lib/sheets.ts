/**
 * 구글 시트로 보내기 (서버 전용)
 *
 * 피드백과 직접 입력 제품을 운영자의 구글 시트에 한 줄씩 쌓는다.
 * 시트 쪽 코드는 scripts/google-sheets-webhook.gs (설정 방법은 README "구글 시트 연결")
 *
 * 환경변수
 *   SHEETS_WEBHOOK_URL     Apps Script 웹 앱 주소 (https://script.google.com/macros/s/.../exec)
 *   SHEETS_WEBHOOK_SECRET  아무 문자열. Apps Script의 SECRET과 같아야 저장된다
 * 둘 다 NEXT_PUBLIC_ 없이 서버에서만 쓴다 (브라우저에 노출하지 않음).
 */

export type SheetName = "feedback" | "submissions";

export function sheetsConfigured(): boolean {
  return Boolean(process.env.SHEETS_WEBHOOK_URL && process.env.SHEETS_WEBHOOK_SECRET);
}

/** 성공하면 true, 설정이 없거나 실패하면 false */
export async function appendToSheet(sheet: SheetName, row: Record<string, unknown>): Promise<boolean> {
  const url = process.env.SHEETS_WEBHOOK_URL;
  const secret = process.env.SHEETS_WEBHOOK_SECRET;
  if (!url || !secret) return false;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // Apps Script는 text/plain이 가장 안정적
      body: JSON.stringify({ secret, sheet, row: { received_at: new Date().toISOString(), ...row } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return data?.ok === true;
  } catch {
    return false;
  }
}

/** 문자열 정리: 앞뒤 공백 제거 + 길이 제한 */
export function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
