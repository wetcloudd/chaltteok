import { Info } from "@/components/icons";
import { DISCLAIMER } from "@/lib/constants";

export function Disclaimer() {
  return (
    <p className="mt-10 flex gap-1.5 text-[12px] leading-relaxed text-label-assistive">
      <Info className="mt-0.5 size-4 shrink-0" />
      {DISCLAIMER}
    </p>
  );
}
