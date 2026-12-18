import Link from "next/link";
import { Drop } from "@/components/icons";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center pt-16 text-center">
      <Drop className="size-12 text-label-assistive" />
      <p className="mt-4 text-[20px] font-bold">찾는 페이지가 없어요</p>
      <p className="mt-1 text-label-alternative">주소가 바뀌었거나 없어진 페이지예요.</p>
      <Button variant="outline" className="mt-6 w-full max-w-[220px]" asChild>
        <Link href="/">처음으로</Link>
      </Button>
    </div>
  );
}
