import type { Metadata } from "next";
import { ResultView } from "@/components/result/ResultView";

export const metadata: Metadata = { title: "찰떡 추천 · 찰떡" };

export default function ResultPage() {
  return <ResultView />;
}
