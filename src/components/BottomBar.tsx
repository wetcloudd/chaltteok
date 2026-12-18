import type { ReactNode } from "react";

/** 화면 아래에 고정되는 주요 버튼 영역 */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] border-t border-line-subtle bg-background px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
      {children}
    </div>
  );
}
