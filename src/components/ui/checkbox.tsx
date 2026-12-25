"use client";

import { Checkbox as MCheckbox } from "@montage-ui/core";

/** 원티드 몽타주 체크박스 */
function Checkbox({
  checked,
  onCheckedChange,
  id,
  className,
  disabled,
}: {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  id?: string;
  className?: string;
  disabled?: boolean;
}) {
  return <MCheckbox id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} className={className} />;
}

export { Checkbox };
