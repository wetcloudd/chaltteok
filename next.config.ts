import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // 외부 이미지 주소를 쓸 때 사용 허락을 받은 도메인만 추가하세요.
    // 예: { protocol: "https", hostname: "images.example-brand.com" }
    remotePatterns: [],
  },
  // 믹스패널 이벤트를 찰떡 도메인(/ingest)으로 받아서 믹스패널로 넘긴다.
  // 광고 차단 프로그램이 mixpanel.com 주소를 막아도 데이터가 들어오게 하는 용도.
  // 믹스패널 주소는 끝에 / 가 붙어서(/track/) 리다이렉트 없이 그대로 넘겨야 한다.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      { source: "/ingest/decide", destination: "https://decide.mixpanel.com/decide" },
      { source: "/ingest/:path*", destination: "https://api-js.mixpanel.com/:path*" },
    ];
  },
  experimental: {
    // Phosphor 아이콘을 쓴 것만 번들에 넣기
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
