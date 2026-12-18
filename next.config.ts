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
