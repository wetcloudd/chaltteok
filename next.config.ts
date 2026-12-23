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
  // 믹스패널 이벤트를 찰떡 도메인(/ctd)으로 받아서 믹스패널로 넘긴다.
  // 광고 차단 프로그램이 mixpanel.com 주소나 '/ingest', '/track/?verbose=' 같은 주소 모양을 막아서,
  // 경로 이름을 짧은 중립 이름으로 바꿨다. (src/lib/analytics.ts 의 API_ROUTES 와 짝)
  // 믹스패널 주소는 끝에 / 가 붙어서(/e/) 리다이렉트 없이 그대로 넘겨야 한다.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const mp = "https://api-js.mixpanel.com";
    return [
      { source: "/ctd/e/", destination: `${mp}/track/` },
      { source: "/ctd/u/", destination: `${mp}/engage/` },
      { source: "/ctd/g/", destination: `${mp}/groups/` },
      { source: "/ctd/r/", destination: `${mp}/record/` },
      { source: "/ctd/f/", destination: `${mp}/flags/` },
      { source: "/ctd/s/", destination: `${mp}/settings/` },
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
