import Image from "next/image";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

/** 제품 사진이 없을 때 카테고리별로 보여줄 대표 이미지 (public/categories) */
const CATEGORY_IMAGES: Partial<Record<Category, string[]>> = {
  "스킨/토너": ["/categories/toner.webp", "/categories/skin.webp"],
  "에센스/세럼/앰플": ["/categories/ample.webp"],
  "로션/크림": ["/categories/cream.webp"],
};

/** 같은 제품은 항상 같은 이미지가 나오도록 이름으로 고른다 */
function pickCategoryImage(category: Category | undefined, key: string) {
  const list = category ? CATEGORY_IMAGES[category] : undefined;
  if (!list?.length) return null;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

/**
 * 제품 이미지. 이미지가 없으면 카테고리 대표 이미지, 그것도 없으면(기타) 브랜드 첫 글자 타일을 보여준다.
 * - 앱 안의 이미지(/products/xxx.jpg)는 next/image로 최적화
 * - 외부 주소는 next.config.ts의 images.remotePatterns에 도메인을 추가해야 최적화되므로, 그 전까지는 일반 img로 표시
 */
export function ProductImage({
  src,
  brand,
  category,
  imageKey,
  alt,
  size = 64,
  className,
}: {
  src: string | null | undefined;
  brand: string;
  category?: Category;
  /** 스킨/토너처럼 이미지가 여러 장일 때 고르는 기준 (보통 제품 이름) */
  imageKey?: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  const box = cn("relative shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-muted", className);

  if (!src) {
    const fallback = pickCategoryImage(category, imageKey || alt || brand);
    if (fallback) {
      return (
        <div aria-hidden style={{ width: size, height: size }} className={cn(box, "bg-white")}>
          <Image src={fallback} alt="" fill sizes={`${size * 2}px`} className="object-contain p-[8%]" />
        </div>
      );
    }
    return (
      <div aria-hidden style={{ width: size, height: size }} className={cn(box, "flex items-center justify-center")}>
        <span className="font-semibold text-label-assistive" style={{ fontSize: Math.round(size * 0.34) }}>
          {(brand || "?").trim().charAt(0)}
        </span>
      </div>
    );
  }

  if (src.startsWith("/")) {
    return (
      <div style={{ width: size, height: size }} className={box}>
        <Image src={src} alt={alt} fill sizes={`${size * 2}px`} className="object-cover" />
      </div>
    );
  }

  return (
    <div style={{ width: size, height: size }} className={box}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 허용 도메인 등록 전 외부 이미지 */}
      <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
    </div>
  );
}
