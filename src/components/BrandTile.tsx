/** 제품 이미지 대신 쓰는 브랜드 첫 글자 타일 */
export function BrandTile({ brand, size = 44 }: { brand: string; size?: number }) {
  const letter = (brand || "?").trim().charAt(0);
  return (
    <div
      aria-hidden
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-[10px] border border-line bg-soft text-[15px] font-semibold text-sub"
    >
      {letter}
    </div>
  );
}
