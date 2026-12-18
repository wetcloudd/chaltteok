/**
 * 찰떡 → 구글 시트 저장용 Apps Script
 *
 * 설정 방법 (README "구글 시트 연결" 참고)
 * 1. 새 구글 시트를 만들고 [확장 프로그램] → [Apps Script]
 * 2. 이 파일 내용을 통째로 붙여넣고, 아래 SECRET을 아무 긴 문자열로 바꾼 뒤 저장
 * 3. [배포] → [새 배포] → 유형: 웹 앱 / 실행: 나 / 액세스 권한: 모든 사용자 → 배포
 * 4. 나온 웹 앱 URL을 Vercel 환경변수 SHEETS_WEBHOOK_URL에,
 *    SECRET 값을 SHEETS_WEBHOOK_SECRET에 넣고 Redeploy
 *
 * 시트 탭 "feedback"(피드백·문의)과 "submissions"(직접 입력 제품)은 처음 저장될 때 자동으로 만들어져요.
 */

const SECRET = "여기에-아무-긴-문자열을-넣으세요";
const ALLOWED_SHEETS = ["feedback", "submissions"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.secret !== SECRET) return json({ ok: false, error: "unauthorized" });
    if (ALLOWED_SHEETS.indexOf(body.sheet) === -1) return json({ ok: false, error: "unknown sheet" });

    const row = body.row || {};
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(body.sheet) || ss.insertSheet(body.sheet);

    // 첫 줄은 제목 줄. 새 항목이 생기면 오른쪽에 제목을 추가한다
    let headers = sheet.getLastColumn() > 0 ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];
    const newKeys = Object.keys(row).filter((k) => headers.indexOf(k) === -1);
    if (newKeys.length > 0) {
      headers = headers.concat(newKeys);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }

    const values = headers.map((h) => {
      const v = row[h];
      if (v === undefined || v === null) return "";
      // =, +, -, @ 로 시작하는 글이 수식으로 실행되지 않게 막는다
      return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v;
    });
    sheet.appendRow(values);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
