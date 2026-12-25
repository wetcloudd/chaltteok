"use client";

import { Button as MButton, IconButton, TextButton } from "@montage-ui/core";
import { isValidElement, type ComponentProps, type ElementType, type ReactElement, type ReactNode } from "react";
import { splitIcons } from "./split-icons";

type Variant = "default" | "outline" | "secondary" | "ghost" | "link" | "destructive";
type Size = "default" | "sm" | "lg" | "icon" | "icon-sm";

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  /** 자식 요소(Link, a)를 버튼 모양으로 그린다 */
  asChild?: boolean;
};

/**
 * 원티드 몽타주 버튼. 예전 shadcn 버튼과 같은 이름·옵션을 그대로 받아서 화면 코드는 바꾸지 않는다.
 * - default: 채운 파란 버튼 / outline: 테두리 버튼 / secondary: 회색 채움
 * - ghost·link: 텍스트 버튼 / icon: 아이콘 버튼
 */
function Button({ variant = "default", size = "default", asChild = false, className, children, ...props }: ButtonProps) {
  // asChild면 자식(Link 등)을 몽타주 버튼의 실제 태그로 쓴다
  let as: ElementType | undefined;
  let rest: Record<string, unknown> = props;
  let inner: ReactNode = children;
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ children?: ReactNode } & Record<string, unknown>>;
    const { children: childChildren, ...childProps } = child.props;
    as = child.type as ElementType;
    rest = { ...props, ...childProps };
    inner = childChildren;
  }

  const fullWidth = /\bw-full\b/.test(className ?? "");
  const cls = className?.replace(/\bw-full\b/, "").trim() || undefined;

  if (size === "icon" || size === "icon-sm") {
    return (
      <IconButton as={as} variant="normal" size={size === "icon" ? "medium" : "small"} className={cls} {...rest}>
        {inner}
      </IconButton>
    );
  }

  const { leading, trailing, content } = splitIcons(inner);

  if (variant === "ghost" || variant === "link") {
    return (
      <TextButton
        as={as}
        color="assistive"
        size={size === "sm" ? "small" : "medium"}
        leadingContent={leading}
        trailingContent={trailing}
        className={cls}
        {...rest}
      >
        {content}
      </TextButton>
    );
  }

  return (
    <MButton
      as={as}
      variant={variant === "default" || variant === "destructive" || variant === "secondary" ? "solid" : "outlined"}
      color={variant === "destructive" ? "negative" : variant === "default" ? "primary" : "assistive"}
      size={size === "sm" ? "small" : "large"}
      fullWidth={fullWidth}
      leadingContent={leading}
      trailingContent={trailing}
      className={cls}
      {...rest}
    >
      {content}
    </MButton>
  );
}


export { Button };
