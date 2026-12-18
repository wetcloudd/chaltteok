"use client";

import { useState } from "react";
import { CaretDown, ChatCircleText, CheckCircle, PaperPlaneTilt, ThumbsDown, ThumbsUp } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics";
import { FEEDBACK_MAX, type Rating } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import type { Concern, SkinType } from "@/lib/types";

/** Mixpanel 문자열 속성은 255자까지만 저장된다 */
const MIXPANEL_TEXT_MAX = 255;

interface FeedbackContext {
  tab: string;
  skinType: SkinType;
  concerns: Concern[];
  shelfCount: number;
}

type Status = "idle" | "sending" | "done" | "error";

export function FeedbackCard({ context }: { context: FeedbackContext }) {
  const [rating, setRating] = useState<Rating | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [review, setReview] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState(""); // 봇 방지용 숨은 칸
  const [status, setStatus] = useState<Status>("idle");

  const choose = (next: Rating) => {
    setRating(next);
    track("feedback_rated", { rating: next, tab: context.tab });
  };

  const submit = async () => {
    if (!rating || status === "sending") return;
    setStatus("sending");
    const source = new URLSearchParams(window.location.search).get("utm_source") ?? "";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, review, contact, website, context: { ...context, source } }),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { stored: boolean };
      track("feedback_submitted", {
        rating,
        review_length: review.trim().length,
        has_contact: contact.trim().length > 0,
        stored_in_sheet: data.stored,
        // 시트가 연결돼 있지 않을 때만 후기 내용을 Mixpanel에 남긴다 (연락처는 절대 보내지 않음)
        ...(data.stored ? {} : { review: review.trim().slice(0, MIXPANEL_TEXT_MAX) }),
      });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  const reset = () => {
    setRating(null);
    setReview("");
    setContact("");
    setReviewOpen(false);
    setStatus("idle");
  };

  if (status === "done") {
    return (
      <Card className="mt-10 items-center py-8 text-center">
        <CheckCircle className="size-10 text-primary" />
        <div>
          <p className="text-[17px] font-bold">소중한 의견 고마워요!</p>
          <p className="mt-1 text-[14px] text-label-alternative">
            {review.trim() && contact.trim() ? "후기는 꼼꼼히 읽고, 필요하면 남겨주신 이메일로 연락드릴게요." : "보내주신 의견은 찰떡을 다듬는 데 쓸게요."}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={reset}>
          의견 더 남기기
        </Button>
      </Card>
    );
  }

  return (
    <Card className="mt-10 gap-5" aria-labelledby="feedback-title">
      <CardHeader>
        <CardTitle id="feedback-title">찰떡 추천, 어땠나요?</CardTitle>
        <CardDescription>써보신 느낌을 알려주시면 서비스를 다듬는 데 큰 도움이 돼요.</CardDescription>
      </CardHeader>

      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="평가">
        <RatingButton active={rating === "good"} onClick={() => choose("good")} icon={<ThumbsUp />} label="좋아요" />
        <RatingButton active={rating === "bad"} onClick={() => choose("bad")} icon={<ThumbsDown />} label="아쉬워요" />
      </div>

      <Collapsible open={reviewOpen} onOpenChange={setReviewOpen} className="rounded-lg bg-muted">
        <CollapsibleTrigger className="flex w-full items-center gap-2 px-4 py-3.5 text-left text-[15px] font-semibold">
          <ChatCircleText className="size-5 text-label-alternative" />
          <span className="flex-1">사용 후기를 알려주세요!</span>
          <CaretDown className={cn("size-4 text-label-assistive transition-transform", reviewOpen && "rotate-180")} />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 px-4 pb-4">
          <div>
            <Label htmlFor="feedback-review" className="sr-only">
              사용 후기
            </Label>
            <Textarea
              id="feedback-review"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              maxLength={FEEDBACK_MAX}
              rows={4}
              className="min-h-24 bg-background"
              placeholder="예: 갖고 있는 토너에 미백 성분이 없다는 걸 처음 알았어요"
            />
            <p className="mt-1 text-right text-[12px] text-label-assistive">
              {review.length}/{FEEDBACK_MAX}
            </p>
          </div>
          <div>
            <Label htmlFor="feedback-contact" className="mb-2 text-[14px]">
              연락받을 이메일 <span className="font-normal text-label-assistive">(선택)</span>
            </Label>
            <Input
              id="feedback-contact"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              maxLength={100}
              className="h-11 bg-background text-[15px]"
              placeholder="answer@example.com"
            />
            <p className="mt-1.5 text-[12px] text-label-assistive">이메일은 후기 관련 연락에만 쓰고, 연락 후 지워요.</p>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* 봇 방지: 사람에게는 보이지 않는 칸 */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {status === "error" && (
        <p className="text-[14px] text-destructive">보내지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      )}

      <Button className="w-full" onClick={submit} disabled={!rating || status === "sending"}>
        <PaperPlaneTilt />
        {status === "sending" ? "보내는 중…" : rating ? "의견 보내기" : "좋아요 또는 아쉬워요를 골라주세요"}
      </Button>
    </Card>
  );
}

function RatingButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "flex h-12 items-center justify-center gap-1.5 rounded-lg border text-[15px] font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20 [&_svg]:size-5",
        active ? "border-primary bg-primary-soft text-primary" : "border-border text-label-neutral hover:bg-muted",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
