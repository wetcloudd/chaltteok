import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";

export const metadata: Metadata = { title: "피부 정보 · 찰떡" };

export default function OnboardingPage() {
  return <OnboardingFlow />;
}
