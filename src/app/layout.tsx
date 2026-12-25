import type { Metadata, Viewport } from "next";
import { AnalyticsBoot } from "@/components/AnalyticsBoot";
import { AppHeader } from "@/components/AppHeader";
import { Providers } from "@/components/Providers";
// 원티드 몽타주 색·글자 토큰 (CSS 변수만, 리셋 없음)
import "@montage-ui/core/theme.css";
// Pretendard는 npm 패키지로 함께 배포 (외부 CDN에 의존하지 않음)
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "찰떡 · 내 피부에 찰떡인 올리브영 화장품",
  description: "갖고 있는 화장품과 피부 고민을 바탕으로, 성분 근거가 있는 올리브영 제품을 추천해요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="min-h-dvh">
        <Providers>
          <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
            <AnalyticsBoot />
            <AppHeader />
            <main className="flex flex-1 flex-col px-5 pb-32 pt-6">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
