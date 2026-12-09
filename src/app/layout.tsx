import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ShelfLink } from "@/components/ShelfLink";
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
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-dvh antialiased">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white/95 px-5 backdrop-blur">
            <Link href="/" className="text-[19px] font-bold tracking-tight">
              찰떡<span className="text-brand">.</span>
            </Link>
            <ShelfLink />
          </header>
          <main className="flex flex-1 flex-col px-5 pb-28 pt-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
