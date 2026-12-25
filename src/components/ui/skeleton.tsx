"use client";

import { Skeleton as MSkeleton } from "@montage-ui/core";

/** 원티드 몽타주 스켈레톤. 높이는 className(h-40 등)으로 정한다 */
function Skeleton({ className }: { className?: string }) {
  return (
    <div className={className}>
      <MSkeleton width="100%" height="100%" radius={16} />
    </div>
  );
}

export { Skeleton };
