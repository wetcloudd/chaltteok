"use client";

import { Divider } from "@montage-ui/core";

/** 원티드 몽타주 구분선 */
function Separator({ className }: { className?: string }) {
  return <Divider color="semantic.line.neutral.tertiary" className={className} />;
}

export { Separator };
