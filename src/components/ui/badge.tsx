import * as React from "react";
import { Slot as SlotPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-sm px-2 py-0.5 text-[12px] font-medium leading-[18px] [&>svg]:pointer-events-none [&>svg]:size-3.5",
  {
    variants: {
      variant: {
        /** 포인트: 내 고민·고함량처럼 강조할 때만 */
        default: "bg-primary-soft text-primary",
        /** 기본 정보 (효과 태그 등) */
        secondary: "bg-secondary text-label-neutral",
        /** 테두리만 (카테고리 등) */
        outline: "border border-border text-label-alternative",
        /** 주의: 포인트 색을 늘리지 않으려고 회색 + 아이콘으로 표현 */
        caution: "border border-border bg-background text-label-neutral",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? SlotPrimitive.Slot : "span";
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
