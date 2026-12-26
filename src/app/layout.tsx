import type { Metadata, Viewport } from "next";
import { AnalyticsBoot } from "@/components/AnalyticsBoot";
import { AppHeader } from "@/components/AppHeader";
import { Providers } from "@/components/Providers";
// 원티드 몽타주 색·글자 토큰 (CSS 변수만, 리셋 없음)
import "@montage-ui/core/theme.css";
// Pretendard는 npm 패키지로 함께 배포 (외부 CDN에 의존하지 않음)
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const SITE_TITLE = "찰떡 · 내 피부에 찰떡인 올리브영 화장품";
const SITE_DESCRIPTION = "피부 고민만 고르면 성분을 보고 나한테 맞는 올리브영 제품을 찾아드려요. 가입 없이 1분이면 돼요.";

export const metadata: Metadata = {
  metadataBase: new URL("https://chaltteok-mu.vercel.app"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  // 스레드·카카오톡·인스타 DM 등에 링크를 올릴 때 보이는 미리보기 카드
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "찰떡",
    url: "/",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "찰떡 - 내 피부에 찰떡인 올리브영 화장품" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og.png"],
  },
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
