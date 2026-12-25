/** 한글 받침 여부에 따라 조사 선택: withJosa("나이아신아마이드", "이", "가") → "나이아신아마이드가" */
export function josa(word: string, withBatchim: string, withoutBatchim: string): string {
  // '소듐디엔에이(PDRN)'처럼 괄호 설명이 붙으면 괄호 앞 단어로 판단한다
  const last = word.trim().replace(/\s*\([^)]*\)$/, "").slice(-1);
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28 > 0 ? withBatchim : withoutBatchim;
  }
  // 숫자·영문으로 끝나면 읽는 소리 기준으로 대략 판단
  if (/[013678lmn]$/i.test(last)) return withBatchim;
  return withoutBatchim;
}

/** 전성분은 많이 들어간 순서로 적혀 있으므로 순번 = 많이 든 순위 */
export function reasonText(order: number): string {
  return order === 1 ? "가장 많이 들어 있어요" : `${order}번째로 많이 들어 있어요`;
}
