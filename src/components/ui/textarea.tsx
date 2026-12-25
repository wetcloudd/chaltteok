"use client";

import { TextArea } from "@montage-ui/core";
import type { ComponentProps } from "react";

/** 원티드 몽타주 여러 줄 입력창 */
function Textarea({ className, rows = 4, value, ...props }: Omit<ComponentProps<"textarea">, "value"> & { value?: string }) {
  return <TextArea width="100%" size="large" minRows={rows} value={value} className={className} {...props} />;
}

export { Textarea };
