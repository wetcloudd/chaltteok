"use client";

import { ContentBadge } from "@montage-ui/core";
import type { ComponentProps } from "react";
import { splitIcons } from "./split-icons";

type Variant = "default" | "secondary" | "outline" | "caution" | "warning";

/**
 * 원티드 몽타주 ContentBadge.
 * - default: 파란 강조 (내 고민·고함량·유효성분) / secondary: 회색 채움 (효과 태그)
 * - outline: 테두리만 (카테고리) / caution: 테두리 + 경고 아이콘 (주의 성분)
 * - warning: 주황 강조 (내 고민에 부족한 효과)
 */
function Badge({ variant = "default", children, className, title }: ComponentProps<"span"> & { variant?: Variant }) {
  const { leading, trailing, content } = splitIcons(children);
  const common = { size: "small" as const, leadingContent: leading, trailingContent: trailing, className, title };
  switch (variant) {
    case "default":
      return (
        <ContentBadge {...common} variant="solid" color="accent" accentColor="semantic.foreground.brand.primary" accentBackgroundColor="semantic.surface.brand.subtle">
          {content}
        </ContentBadge>
      );
    case "warning":
      return (
        <ContentBadge {...common} variant="solid" color="accent" accentColor="semantic.foreground.cautionary.primary" accentBackgroundColor="semantic.surface.cautionary.primary">
          {content}
        </ContentBadge>
      );
    case "secondary":
      return (
        <ContentBadge {...common} variant="solid" color="neutral">
          {content}
        </ContentBadge>
      );
    default:
      return (
        <ContentBadge {...common} variant="outlined" color="neutral">
          {content}
        </ContentBadge>
      );
  }
}

export { Badge };
