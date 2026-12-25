import { Flask, WarningCircle } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABEL } from "@/lib/constants";
import type { Active, Category, Highlight } from "@/lib/types";

/** 효과 태그: 회색 (내 고민과 맞으면 focus로 포인트 색) */
export function EffectBadge({ children, focus = false }: { children: React.ReactNode; focus?: boolean }) {
  return <Badge variant={focus ? "default" : "secondary"}>{children}</Badge>;
}

/** 주의 태그: 포인트 색 대신 아이콘으로 구분 */
export function CautionBadge({ children }: { children: React.ReactNode }) {
  return (
    <Badge variant="caution">
      <WarningCircle />
      {children}
    </Badge>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  return <Badge variant="outline">{CATEGORY_LABEL[category]}</Badge>;
}

/** 고함량 태그: 나이아신아마이드 5%↑, 판테놀 5%↑ */
export function HighlightBadge({ highlight }: { highlight: Highlight }) {
  return (
    <Badge variant="default" title={highlight.description}>
      <Flask />
      {highlight.text}
    </Badge>
  );
}

/** 포인트 성분 태그: PDRN, 세콜지, 5중 히알루론산 등. 고함량 태그와 같은 모양으로 보여준다 */
export function ActiveBadge({ active }: { active: Active }) {
  return (
    <Badge variant="default" title={active.description}>
      <Flask />
      {active.label}
    </Badge>
  );
}
