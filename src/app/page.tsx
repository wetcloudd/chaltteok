import { HomeActions } from "@/components/home/HomeActions";
import { Disclaimer } from "@/components/Disclaimer";

const STEPS = [
  { title: "피부 정보 입력", body: "피부타입과 고민을 골라요" },
  { title: "내 화장대 등록", body: "갖고 있는 제품을 검색하거나 전성분을 붙여넣어요" },
  { title: "찰떡 추천", body: "부족한 효과를 채워줄 제품을 성분 근거와 함께 보여줘요" },
];

export default function HomePage() {
  return (
    <>
      <section className="pt-6">
        <p className="mb-3 text-[13px] font-semibold text-brand">올리브영 성분 추천</p>
        <h1 className="text-[30px] font-bold leading-[1.3] tracking-tight">
          내 피부에
          <br />
          찰떡인 화장품,
          <br />
          성분으로 찾아요
        </h1>
        <p className="mt-4 text-[15px] text-sub">
          갖고 있는 제품과 피부 고민을 바탕으로, 왜 맞는지 성분까지 알려주는 추천을 받아보세요.
        </p>
      </section>

      <ol className="mt-10 space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-[12px] border border-line p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-soft text-[13px] font-semibold text-sub">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{s.title}</p>
              <p className="mt-0.5 text-[13px] text-sub">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <Disclaimer />
      <HomeActions />
    </>
  );
}
