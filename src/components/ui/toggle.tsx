"use client";

import { Chip } from "@montage-ui/core";
import type { ReactNode } from "react";
import { splitIcons } from "./split-icons";

/** 선택 칩 (피부 고민·카테고리 필터). 원티드 몽타주 Chip */
function Toggle({
  pressed = false,
  onPressedChange,
  size = "default",
  disabled,
  className,
  children,
}: {
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  size?: "default" | "sm";
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const { leading, trailing, content } = splitIcons(children);
  return (
    <Chip
      variant={size === "sm" ? "solid" : "outlined"}
      size={size === "sm" ? "small" : "large"}
      active={pressed}
      aria-pressed={pressed}
      disabled={disabled}
      leadingContent={leading}
      trailingContent={trailing}
      className={className}
      onClick={() => onPressedChange?.(!pressed)}
    >
      {content}
    </Chip>
  );
}

export { Toggle };
