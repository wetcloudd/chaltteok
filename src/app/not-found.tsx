import { ButtonLink } from "@/components/Button";

export default function NotFound() {
  return (
    <div className="pt-16 text-center">
      <p className="text-[40px] font-bold text-line">404</p>
      <p className="mt-2 text-sub">찾는 페이지가 없어요.</p>
      <div className="mx-auto mt-6 max-w-[220px]">
        <ButtonLink href="/" variant="secondary">
          처음으로
        </ButtonLink>
      </div>
    </div>
  );
}
