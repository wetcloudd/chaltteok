# 찰떡

올리브영 제품 중 원하는 효과에 맞춰 성분을 조합해 제품을 추천하는 서비스. 기획은 [PRD.md](./PRD.md) 참고.

## 시작하기

```bash
npm install
cp .env.example .env.local   # Mixpanel 토큰 넣기 (없어도 동작)
npm run dev                  # http://localhost:3000
```

## 폴더 구조

```
src/
├─ app/                         페이지와 API (Next.js App Router)
│  ├─ page.tsx                  랜딩
│  ├─ onboarding/               피부타입 → 피부고민 2단계
│  ├─ shelf/                    내 화장대 (검색해서 담기, 빼기)
│  │  └─ new/                   화장품 직접 입력 (전성분 붙여넣기 + 분석 미리보기)
│  ├─ result/                   추천 결과 (내 제품과 찰떡 / 고민별 추천)
│  ├─ products/[id]/            제품 상세 성분 분석 (빌드 때 전부 미리 생성)
│  └─ api/
│     ├─ products/              GET  제품명 자동완성
│     ├─ analyze/               POST 전성분 정리 + 사전 매칭
│     └─ recommend/             POST 내 화장대 분석 + 탭별 추천
├─ components/
│  ├─ ui/                       shadcn/ui 컴포넌트 (Button, Badge, Card, Tabs, Checkbox …)
│  ├─ icons.ts                  Phosphor 아이콘 모음 (아이콘은 여기서만 import)
│  ├─ Tags.tsx                  효과·주의·카테고리·고함량 배지
│  ├─ ProductImage.tsx          제품 이미지 (없으면 브랜드 첫 글자)
│  ├─ IngredientInfo.tsx        성분 설명 펼치기
│  └─ home/ onboarding/ shelf/ result/ product/   화면별 조각
├─ lib/
│  ├─ types.ts                  데이터 타입, 효과·주의 태그 목록
│  ├─ constants.ts              피부타입·고민·감점표·배합 순서 가중치 (PRD 7장)
│  ├─ parse.ts                  전성분 원문 → 성분 배열 (scripts/build_products.py와 같은 규칙)
│  ├─ analyze.ts                성분 → 효과 태그·강도
│  ├─ concentration.ts          고함량 태그 규칙 (나이아신아마이드·판테놀 5% 이상)
│  ├─ details.ts                성분 상세 설명 찾기
│  ├─ recommend.ts              추천 점수 계산 (PRD 7.3)
│  ├─ data.ts                   JSON 읽기·검색 (서버 전용)
│  ├─ storage.ts                localStorage (피부 정보, 내 화장대)
│  └─ analytics.ts              Mixpanel 이벤트 (PRD 10장)
└─ data/
   ├─ products.json             제품 DB
   ├─ ingredients.json          성분 사전
   └─ ingredient_details.json   성분 상세 설명
public/products/                제품 이미지 ({상품번호}.jpg)
scripts/                        구글시트 CSV → JSON 변환 (Python)
```

## 디자인 규칙 (원티드 톤)

- 색은 `src/app/globals.css`의 변수로만 쓴다. 포인트 색은 `primary`(#0066FF) 하나.
- 글자색은 `text-foreground` / `text-label-neutral` / `text-label-alternative` / `text-label-assistive` 4단계.
- 아이콘은 Phosphor Regular. 새 아이콘은 https://phosphoricons.com 에서 찾아 `src/components/icons.ts`에 추가.
- shadcn 컴포넌트 추가: `npx shadcn@latest add dialog` 처럼 실행하면 `src/components/ui/`에 들어오고, 같은 색 변수를 그대로 써요.
  추가된 컴포넌트 안의 `lucide-react` 아이콘은 Phosphor로 바꿔 주세요.

## 구글 시트 연결 (피드백·문의, 직접 입력 제품)

결과 화면 하단의 피드백·사용 후기와, 사용자가 "찰떡 DB에 제안하기"로 보낸 제품이 구글 시트에 한 줄씩 쌓여요.

1. 새 구글 시트를 만들어요. 이름 예: `찰떡 운영`
2. 시트 메뉴 **확장 프로그램 → Apps Script**를 열어요.
3. `scripts/google-sheets-webhook.gs` 내용을 통째로 붙여넣고, 맨 위 `SECRET`을 아무 긴 문자열로 바꾼 뒤 저장해요.
4. **배포 → 새 배포 → 유형 선택(톱니) → 웹 앱**
   - 실행 사용자: **나**
   - 액세스 권한이 있는 사용자: **모든 사용자**
   - 배포 → 권한 승인(내 구글 계정) → 나온 **웹 앱 URL** 복사
5. Vercel → Settings → Environment Variables에 추가하고 **Redeploy**
   - `SHEETS_WEBHOOK_URL` = 웹 앱 URL
   - `SHEETS_WEBHOOK_SECRET` = 3번에서 정한 문자열
6. 배포된 사이트에서 피드백을 하나 보내고, 시트에 `feedback` 탭이 생기면 성공

연결 전에도 앱은 동작해요. 피드백의 평가와 후기 내용(255자까지)은 Mixpanel `feedback_submitted` 이벤트로 남고, 이메일과 제품 제안은 저장되지 않아요.

### 제안받은 제품을 DB에 넣는 방법
1. 시트 `submissions` 탭에서 `similar_in_db`(이미 있는 제품인지)와 `ingredients_clean`(정리된 성분)을 확인해요.
2. 맞으면 `status`를 `승인`으로 바꾸고, 제품 시트(products.csv)에 행을 추가해요. 올리브영 상품번호와 링크도 채워요.
3. 아래 "데이터 갱신" 순서대로 JSON을 다시 만들어 배포해요.

## 데이터 갱신

1. 구글시트에서 제품·전성분 수정 → CSV로 내려받기
2. `python3 scripts/build_products.py 경로/products.csv` → `data/products.json`, `data/ingredient_frequency.csv`, `data/check_report.txt`
3. 성분 사전 수정이 필요하면 `scripts/build_ingredients.py`의 규칙을 고치고 `python3 scripts/build_ingredients.py`
4. 만들어진 `products.json`, `ingredients.json`을 `src/data/`에 덮어쓰기
5. `npm run build`로 확인 후 GitHub에 push → Vercel이 자동 배포

> 스크립트는 `scripts/` 기준으로 상위의 `data/` 폴더를 씁니다. 결과 JSON을 `src/data/`로 옮기는 것을 잊지 마세요.

## 배포 (Vercel)

1. GitHub에 이 폴더를 올린다 (`.env.local`은 `.gitignore`에 있어서 올라가지 않음)
2. Vercel에서 저장소를 Import → Framework는 Next.js 자동 인식
3. Settings → Environment Variables에 `NEXT_PUBLIC_MIXPANEL_TOKEN` 추가 → Redeploy

## Mixpanel 이벤트

`landing_viewed`, `onboarding_started`, `skin_type_selected`, `concerns_selected`, `product_searched`, `product_not_found`,
`product_added`, `product_removed`, `custom_product_started`, `custom_product_added`, `recommendation_viewed`,
`product_detail_viewed`, `oliveyoung_clicked`

전성분 원문과 개인정보는 보내지 않습니다.
