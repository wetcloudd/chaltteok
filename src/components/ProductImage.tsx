import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * 제품 이미지. 이미지가 없으면 브랜드 첫 글자 타일을 보여준다.
 * - 앱 안의 이미지(/products/xxx.jpg)는 next/image로 최적화
 * - 외부 주소는 next.config.ts의 images.remotePatterns에 도메인을 추가해야 최적화되므로, 그 전까지는 일반 img로 표시
 */
export function ProductImage({
  src,
  brand,
  alt,
  size = 64,
  className,
}: {
  src: string | null | undefined;
  brand: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  const box = cn("relative shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-muted", className);

  if (!src) {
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
