import { Children, isValidElement, type ReactNode } from "react";

/** 앞·뒤에 붙은 아이콘을 몽타주의 leadingContent / trailingContent 로 옮기기 위해 나눈다 */
export function splitIcons(children: ReactNode) {
  const items = Children.toArray(children);
  const isIcon = (n: ReactNode) => isValidElement(n) && typeof n.type !== "string";
  const leading = items.length > 1 && isIcon(items[0]) ? items.shift() : undefined;
  const trailing = items.length > 1 && isIcon(items[items.length - 1]) ? items.pop() : undefined;
  return { leading, trailing, content: items };
}
