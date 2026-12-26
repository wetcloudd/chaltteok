"""찰떡 제품 DB 빌드 스크립트

사용법:
    python3 scripts/build_products.py data/products_raw.csv

입력: 구글시트에서 내려받은 CSV
      (상품번호, 브랜드, 제품명, 카테고리, URL, 제형, 용량, 가격, 전성분 원문, 확인일)
출력:
    data/products.json             제품 + 정리된 성분 배열(배합 순서 포함)
    data/ingredient_frequency.csv  등장 빈도순 성분 목록
    data/products_clean.csv        상품번호·브랜드·URL을 정리한 시트 (다시 붙여넣기용)
    data/check_report.txt          확인이 필요한 항목
"""

import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE_URL = "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo="

# 제품명 앞부분으로 브랜드를 추정할 때 쓰는 목록 (브랜드 칸이 비어 있을 때만 사용)
KNOWN_BRANDS = [
    "더랩바이블랑두", "라로슈포제", "폴라초이스", "디오디너리", "블랑네이처", "바이오힐보",
    "바이오더마", "에스네이처", "에스트라", "라운드랩", "브링그린", "넘버즈인", "토니모리",
    "이즈앤트리", "셀라딕스", "비플레인", "마녀공장", "셀리맥스", "아포테", "제로이드",
    "토리든", "아누아", "아비브", "라네즈", "웰라쥬", "닥터지", "달바", "톤28",
]

# 자주 나오는 오타 교정
BRAND_FIXES = {"이아오페": "아이오페"}

HEADER_KEYS = ["상품번호", "브랜드", "제품명", "카테고리", "URL", "제형", "용량", "가격", "전성분 원문", "확인일", "이미지"]


def display_name(name: str) -> str:
    """화면에 보여줄 제품명: 올리브영 기획·증정 문구를 뗀다. 시트 원본은 그대로 둔다.
    예: '[어워즈] 아비브 부활초 크림 75ml 더블 기획' → '아비브 부활초 크림 75ml'"""
    s = re.sub(r"^(\[[^\]]*\]\s*)+", "", name)
    s = re.sub(r"\s*\((?:\+|증정|[^)]*\+)[^)]*\)\s*$", "", s)        # (+리필 50ml), (80ml+40ml)
    s = re.sub(r"\s*\((?:기획|단품|더블|리필|대용량)[^)]*\)", "", s)   # (기획/더블)
    s = re.sub(r"\s(?:\d{4}\s)?어워즈(?=\s)", "", s)                  # 중간의 '어워즈'
    for _ in range(3):
        s = re.sub(r"\s*(?:\d{2,4}\s*)?(?:어워즈|더블|리필|한정|스페셜|기획/단품|기획|단품/?|1\+1|2입|택\s?1"
                   r"|기획세트|세트|증정|홀리데이)(?:\s*기획)?\s*$", "", s)
    return re.sub(r"\s*/\s*$", "", s).strip() or name


def extract_goods_no(url: str) -> str:
    qs = parse_qs(urlparse(url.strip()).query)
    value = qs.get("goodsNo", [""])[0]
    return value.strip()


def guess_brand(name: str) -> str:
    for brand in sorted(KNOWN_BRANDS, key=len, reverse=True):
        if name.startswith(brand):
            return brand
    return name.split()[0] if name else ""


def split_ingredients(raw: str) -> list[str]:
    """쉼표로 나누되, 괄호 안의 쉼표는 나누지 않는다.
    예: '정제수, 1,2-헥산다이올, 병풀추출물(1,000ppm)' → 3개
    """
    text = raw.replace("\n", ",").replace("\r", ",").replace("，", ",").replace("、", ",")
    parts, buf, depth = [], [], 0
    for i, ch in enumerate(text):
        if ch in "([{（":
            depth += 1
        elif ch in ")]}）":
            depth = max(0, depth - 1)
        if ch == "," and depth == 0:
            # '1,2-헥산다이올'(위치 번호)이나 '1,000'(천 단위)의 쉼표는 성분명의 일부
            so_far = "".join(buf).strip()
            rest = text[i + 1:i + 5]
            is_locant = re.fullmatch(r"\d+(,\d+)*", so_far) and re.match(r"\s?\d", rest)  # '1, 2-헥산다이올'도
            is_thousands = so_far[-1:].isdigit() and re.match(r"\d{3}(?!\d)", rest)
            if is_locant or is_thousands:
                buf.append(ch)
                continue
            parts.append("".join(buf))
            buf = []
        else:
            buf.append(ch)
    parts.append("".join(buf))
    return [p for p in parts]


# 전성분 맨 앞에 붙은 구성품 이름·안내 문구 (본품 성분은 그 뒤부터 시작)
LEADING_LABELS = [
    r"^\s*\[[^\]]{1,60}\]\s*",                              # [토너] 정제수 / [보습올인원] 정제수
    r"^\s*\(\d제\)\s*",                                     # (1제) 정제수
    r"^\s*\d\)\s*\d제\([^)]*\)\s*",                          # 1) 1제(내상) 정제수
    r"^\s*\*[^,]{5,90}?함유\s*(?=정제수)",                     # *7 Cera Complex ... 복합체 함유정제수
    r"^[^,]{0,60}?\[전성분\]\s*",                             # 본품ㅣ설화수 ... [전성분] 정제수
    r"^[^,]{0,60}?전성분\s*:\s*",                             # 모이스춰 써지 ... 전성분 :정제수
    r"^\s*[*●]\s*[^,:]{1,40}?:\s*",                          # * 에스네이처 아쿠아 스쿠알란 세럼 : 정제수
    r"^\s*-\s*[^,]{1,40}?\([^)]*ml[^)]*\)\s*",               # - 마데카크림 타임리버스(50ml, 15ml) 정제수
]

# 기획 세트에 함께 붙은 다른 구성품 성분의 시작 표시
SET_MARKERS = [
    r"\s\(\d제\)",                                          # (2제) 정제수
    r"\d\)\s*\d제\(",                                        # 2) 2제(외상) 정제수
    r"\s-\s*[가-힣][^,]{0,30}\(\d+\s*ml",                     # - 마데카 크림(15ml) 정제수
    r"\s\[[^\]]{1,40}\]",                                   # [세럼], [토너], [증정-...]
    r"(?<=[가-힣A-Za-z0-9)])\[[^\]]{2,40}\]",                 # 하이알루로닉애씨드[토너]정제수 (붙어 있는 경우)
    r"\s●",                                                    # ● 인텐시브 크림 :
    r"\s\*?\s*[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ]{0,30}\s?:\s?",     # 세럼 : / 에스네이처 아쿠아 스쿠알란 수분크림 :
    r"\s*증정품\s*\d*\s*:",                                    # 증정품1: 설화수 윤조에센스
    r"\s-\s+[가-힣][^,]{0,20}(?:마스크|크림|세럼|토너|패드|앰플)",  # -  더마 마스크 정제수
    r"\s\*(?:젤크림|크림|세럼|토너|마스크|패드)\s",               # *젤크림 정제수
    r"\s-\s*(?:마스크|크림|세럼|토너|패드|앰플)\s",               # - 마스크 정제수
]
# 성분이 아닌 설명·주석
FOOTNOTES = [
    r"\s\*\s*레티놀 함량.*$", r"\*\s*\d+X\s.*$", r"\(순수레티놀[^)]*\)",
    r"\s히아루론산 총량.*$", r"\s\*CeraACT.*$", r"\(\*[^)]*\)", r"\s\(BI [^)]*\)",
    r"\s\*[^,*]*™\s*$", r"\*\s*PDRN\s*:[^,]*$",
    r"\s\*[가-힣 ]{1,20}성분\([^)]*\)\s*$",                 # *세라마이드 성분(30,250ppb)
    r"\s\*[^,*]{2,40}\d[\d,.]*\s*ppm\s*$",                  # *7 세라 콤플렉스 11,000 ppm
    r"\*+\s*표시\s*:.*$",                                    # 리날룰*표시: belif original formula ...
    r"※.*$",                                                # 리모넨※ ※ 식물유래 에센셜오일 ...
    r"\.{2,}\d*\s*$",                                        # 판매처에서 잘린 끝부분 '...1'
]
# 오타·줄바꿈으로 깨진 성분명 교정
ALIASES = {
    "1,2-산다이올": "1,2-헥산다이올", "1,2헥산다이올": "1,2-헥산다이올",
    "하이드콜라이즈드하이알루로닉애씨드": "하이드롤라이즈드하이알루로닉애씨드",
    "폴리글리세릴6라우레이트": "폴리글리세릴-6라우레이트",
    "트레할로스": "트레할로오스", "자이리톨": "자일리톨", "리솔레시틴": "라이소레시틴",
    "하이드록시에틸셀롤로오스": "하이드록시에틸셀룰로오스", "다이카프릴릴에테르": "다이카프릴릴에터",
}


def main_product_part(raw: str) -> tuple[str, str | None]:
    """세트 상품이면 첫 번째(본품) 성분만 남긴다. (남긴 텍스트, 잘라낸 표시) 반환"""
    text = raw.strip().strip('"').strip()
    for pat in LEADING_LABELS:
        text = re.sub(pat, "", text, count=1, flags=re.I)
    cut_at, label = len(text), None
    for pat in SET_MARKERS:
        m = re.search(pat, text)
        if m and m.start() < cut_at:
            cut_at, label = m.start(), m.group().strip()
    return text[:cut_at], label


def remove_footnotes(text: str) -> str:
    for pat in FOOTNOTES:
        text = re.sub(pat, "", text)
    return text


def is_space_separated(text: str) -> bool:
    commas = len([1 for i, ch in enumerate(text) if ch == "," and not (
        i > 0 and i + 1 < len(text) and text[i - 1].isdigit() and text[i + 1].isdigit())])
    return commas < 3 and len(text.split()) > 5


def clean_ingredient(name: str) -> str:
    s = name.strip()
    s = s.replace("（", "(").replace("）", ")")
    s = re.sub(r"\s+", " ", s)                      # 연속 공백 → 한 칸
    s = re.sub(r"\s*\(\s*", "(", s)                  # 괄호 안쪽 공백 제거
    s = re.sub(r"\s*\)", ")", s)
    s = re.sub(r"^\[?\+/-\]?\s*", "", s)             # [+/-] 표기 제거
    s = s.replace("*", "").strip(" .·\"")            # 별표, 끝의 마침표 등 제거
    s = s.replace(" ", "")                            # 줄바꿈으로 생긴 띄어쓰기 제거
    s = s.replace("폴리그리세릴", "폴리글리세릴").replace("카프릴릴/카프릭트라이", "카프릴릭/카프릭트라이")
    if s == "토코페롤10":
        s = "토코페롤"
    return ALIASES.get(s, s)


# 같은 성분의 다른 표기 → 사전 이름 (src/lib/parse.ts 의 KEY_ALIASES 와 같게 유지)
KEY_ALIASES = {"덱스판테놀": "판테놀", "디-판테놀": "판테놀", "D-판테놀": "판테놀"}


def base_name(name: str) -> str:
    """빈도 집계·사전 매칭용: 괄호 속 함량만 뗀 이름.
    예: '나이아신아마이드(5%)' → '나이아신아마이드', '하이드로제네이티드폴리(C6-14올레핀)'은 그대로"""
    base = re.sub(r"\([^)]*(?:ppm|ppb|%|IU|징크로서)[^)]*\)", "", name, flags=re.I).strip()
    base = re.sub(r"\d[\d,.]*(?:ppm|ppb|%)$", "", base, flags=re.I).strip()   # '판테놀50,000ppm' → '판테놀'
    return KEY_ALIASES.get(base, base)


def main(src: str) -> None:
    src_path = Path(src)
    out_dir = src_path.parent
    rows = list(csv.reader(src_path.open(encoding="utf-8-sig")))

    # 헤더 줄 찾기 (맨 위 빈 줄이 있어도 동작)
    header_idx = next(i for i, r in enumerate(rows) if "제품명" in [c.strip() for c in r])
    header = [c.strip() for c in rows[header_idx]]
    col = {k: header.index(k) for k in HEADER_KEYS if k in header}

    products, issues = [], []
    seen_ids: dict[str, int] = {}
    name_to_ids = defaultdict(list)
    freq, freq_products = Counter(), defaultdict(set)

    for line_no, r in enumerate(rows[header_idx + 1:], start=header_idx + 2):
        r = r + [""] * (len(header) - len(r))
        get = lambda k: r[col[k]].strip() if k in col else ""
        name, url = get("제품명"), get("URL")
        if not name and not url:
            continue  # 빈 줄(카테고리 구분용) 건너뛰기

        goods_no = get("상품번호") or extract_goods_no(url)
        if not goods_no:
            issues.append(f"[{line_no}행] 상품번호를 찾을 수 없음: {name}")
            continue

        brand = get("브랜드") or guess_brand(name)
        brand = BRAND_FIXES.get(brand, brand)
        if get("브랜드") and BRAND_FIXES.get(get("브랜드")):
            issues.append(f"[{line_no}행] 브랜드 오타 교정: {get('브랜드')} → {brand}")

        if goods_no in seen_ids:
            issues.append(f"[{line_no}행] 상품번호 중복 ({goods_no}), {seen_ids[goods_no]}행과 같은 제품이라 건너뜀: {name}")
            continue
        seen_ids[goods_no] = line_no
        name_to_ids[name].append(goods_no)

        if re.search(r"기획|한정|리필|세트", name):
            issues.append(f"[{line_no}행] 제품명에 기획/한정/리필 표현이 있음 (본품명으로 바꾸는 걸 권장): {name}")

        raw = get("전성분 원문")
        ingredients = []
        if not raw:
            issues.append(f"[{line_no}행] 전성분 비어 있음: {name}")
        if raw:
            main_text, cut_label = main_product_part(raw)
            if cut_label:
                issues.append(f"[{line_no}행] 세트 구성품 성분 제거 ('{cut_label}' 이후 삭제): {name}")
            main_text = remove_footnotes(main_text)
            if is_space_separated(main_text):
                issues.append(f"[{line_no}행] 쉼표 없이 띄어쓰기로 구분돼 있어 띄어쓰기 기준으로 나눔: {name}")
                pieces = main_text.split()
            else:
                pieces = split_ingredients(main_text)
            for part in pieces:
                cleaned = clean_ingredient(part)
                if not cleaned:
                    continue
                if re.search(r"[:]|IU|함량|총량|\s\d+$", part):
                    issues.append(f"[{line_no}행] 성분이 아닌 텍스트일 수 있음 '{part.strip()}': {name}")
                ingredients.append({"order": len(ingredients) + 1, "name": cleaned, "key": base_name(cleaned)})
                key = base_name(cleaned)
                freq[key] += 1
                freq_products[key].add(goods_no)

        price_digits = re.sub(r"[^\d]", "", get("가격"))
        products.append({
            "id": goods_no,
            "brand": brand,
            "name": display_name(name),
            "category": get("카테고리"),
            "texture": get("제형") or None,
            "volume": get("용량") or None,
            "price": int(price_digits) if price_digits else None,
            "oliveyoung_url": BASE_URL + goods_no,
            # 이미지: 비워두면 public/products/{상품번호}.jpg 가 있을 때 자동으로 연결
            "image_url": get("이미지") or (
                f"/products/{goods_no}.jpg" if (Path(__file__).resolve().parent.parent / "public" / "products" / f"{goods_no}.jpg").exists() else None
            ),
            "ingredients_raw": raw or None,
            "ingredients": ingredients,
            "ingredient_count": len(ingredients),
            "source": "manual",
            "status": "approved" if ingredients else "needs_ingredients",
            "verified_at": get("확인일") or None,
        })

    by_list = defaultdict(list)
    for p in products:
        if p["ingredients"]:
            by_list[tuple(i["name"] for i in p["ingredients"])].append(p["name"])
    for names in by_list.values():
        if len(names) > 1:
            issues.append(f"서로 다른 제품인데 성분이 완전히 같음 (복사 실수 가능성): {names}")

    for name, ids in name_to_ids.items():
        if len(ids) > 1:
            issues.append(f"같은 제품명, 다른 상품번호 {ids}: {name} (용량·구성이 다른 상품인지 확인)")

    # 출력 1: products.json
    (out_dir / "products.json").write_text(
        json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # 출력 2: 빈도순 성분 목록
    with (out_dir / "ingredient_frequency.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["순위", "성분명", "등장 횟수", "포함 제품 수", "포함 비율(%)"])
        total = sum(1 for p in products if p["ingredients"]) or 1
        for rank, (name, count) in enumerate(freq.most_common(), start=1):
            n = len(freq_products[name])
            w.writerow([rank, name, count, n, round(n / total * 100, 1)])

    # 출력 3: 정리된 시트 (전성분 채우기용)
    with (out_dir / "products_clean.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(HEADER_KEYS)
        for p in products:
            w.writerow([p["id"], p["brand"], p["name"], p["category"], p["oliveyoung_url"],
                        p["texture"] or "", p["volume"] or "", p["price"] or "",
                        p["ingredients_raw"] or "", p["verified_at"] or "", p["image_url"] or ""])

    # 출력 4: 확인 리포트
    filled = sum(1 for p in products if p["ingredients"])
    by_cat = Counter(p["category"] for p in products)
    summary = [
        f"제품 수: {len(products)}개",
        f"전성분 입력 완료: {filled}개 / 미입력: {len(products) - filled}개",
        "카테고리별: " + ", ".join(f"{k} {v}개" for k, v in by_cat.items()),
        f"고유 성분 수: {len(freq)}개",
        "",
        "확인이 필요한 항목:",
    ] + [f"- {x}" for x in issues]
    (out_dir / "check_report.txt").write_text("\n".join(summary) + "\n", encoding="utf-8")
    print("\n".join(summary))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/products_raw.csv")
