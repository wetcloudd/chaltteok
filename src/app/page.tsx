import { HomeActions } from "@/components/home/HomeActions";
import { Disclaimer } from "@/components/Disclaimer";
import { Basket, Sparkle, UserCircle } from "@/components/icons";

const STEPS = [
  { icon: UserCircle, title: "피부 정보 입력", body: "피부타입과 요즘 신경 쓰이는 고민을 골라요" },
  { icon: Basket, title: "내 화장대 등록", body: "쓰고 있는 제품을 검색하거나 전성분을 붙여넣어요" },
  { icon: Sparkle, title: "찰떡 추천", body: "부족한 효과를 채워줄 제품을 성분 근거와 함께 보여줘요" },
];

export default function HomePage() {
  return (
    <>
      <section className="pt-4">
        <p className="mb-3 text-[14px] font-semibold text-primary">올리브영 성분 추천</p>
        <h1 className="text-[32px] font-bold leading-[1.3] tracking-[-0.03em]">
          내 피부에
          <br />
          찰떡인 화장품,
          <br />
          성분으로 찾아요
        </h1>
        <p className="mt-4 text-[16px] text-label-alternative">
          갖고 있는 제품과 피부 고민을 바탕으로, 왜 맞는지 성분까지 알려드려요.
        </p>
      </section>

      <ol className="mt-10 divide-y divide-line-subtle rounded-lg border border-border">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="flex items-center gap-4 p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-6 text-label-neutral" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-label-assistive">STEP {i + 1}</p>
              <p className="font-semibold">{title}</p>
              <p className="text-[14px] text-label-alternative">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <Disclaimer />
      <HomeActions />
    </>
  );
}
