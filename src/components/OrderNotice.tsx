import { Info } from "@/components/icons";
import { cn } from "@/lib/utils";

/** '전성분은 많이 들어간 순서로 적혀 있어요' 안내. 결과 화면과 상세 페이지에서 같이 쓴다 */
export function OrderNotice({ className }: { className?: string }) {
  return (
    <p className={cn("flex gap-1.5 rounded-lg bg-muted px-3 py-2.5 text-[13px] leading-relaxed text-label-alternative", className)}>
      <Info className="mt-0.5 size-4 shrink-0" />
      <span>
        <b className="font-semibold text-label-neutral">전성분은 많이 들어간 순서로 적혀 있어요.</b> 앞 순서일수록 많이
        들어 있다는 뜻이에요. 1% 이하 성분은 순서가 섞일 수 있어요.
      </span>
    </p>
  );
}
