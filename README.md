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
├─ components/                  화면 조각 (공통 UI + 화면별 폴더)
├─ lib/
│  ├─ types.ts                  데이터 타입, 효과·주의 태그 목록
│  ├─ constants.ts              피부타입·고민·감점표·배합 순서 가중치 (PRD 7장)
│  ├─ parse.ts                  전성분 원문 → 성분 배열 (scripts/build_products.py와 같은 규칙)
│  ├─ analyze.ts                성분 → 효과 태그·강도
│  ├─ recommend.ts              추천 점수 계산 (PRD 7.3)
│  ├─ data.ts                   JSON 읽기·검색 (서버 전용)
│  ├─ storage.ts                localStorage (피부 정보, 내 화장대)
│  └─ analytics.ts              Mixpanel 이벤트 (PRD 10장)
└─ data/
   ├─ products.json             제품 DB
   └─ ingredients.json          성분 사전
scripts/                        구글시트 CSV → JSON 변환 (Python)
```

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
