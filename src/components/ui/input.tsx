"use client";

import { TextField, TextFieldContent } from "@montage-ui/core";
import type { ComponentProps, ReactNode } from "react";

/** 원티드 몽타주 입력창. leadingIcon을 주면 왼쪽에 아이콘(검색 등)을 붙인다 */
function Input({
  className,
  leadingIcon,
  size: _size,
  ...props
}: Omit<ComponentProps<"input">, "size" | "onReset"> & { leadingIcon?: ReactNode; size?: never }) {
  void _size;
  return (
    <TextField
      width="100%"
      size="large"
      className={className}
      leadingContent={leadingIcon ? <TextFieldContent variant="icon">{leadingIcon}</TextFieldContent> : undefined}
      {...props}
    />
  );
}

export { Input };
