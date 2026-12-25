"use client";

import { RadioGroup as MRadioGroup, RadioGroupItem as MRadioGroupItem } from "@montage-ui/core";
import type { ReactNode } from "react";

/** 원티드 몽타주 라디오 */
function RadioGroup({
  value,
  onValueChange,
  className,
  children,
  "aria-label": ariaLabel,
}: {
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
}) {
  return (
    <MRadioGroup value={value} onValueChange={onValueChange} aria-label={ariaLabel} className={className ?? "grid gap-2.5"}>
      {children}
    </MRadioGroup>
  );
}

function RadioGroupItem({ value, "aria-label": ariaLabel }: { value: string; "aria-label"?: string }) {
  return <MRadioGroupItem value={value} aria-label={ariaLabel} tight />;
}

export { RadioGroup, RadioGroupItem };
