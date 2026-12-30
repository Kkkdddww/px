import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "탭인 | 농구 픽업게임 소셜 플랫폼",
    short_name: "탭인",
    description: "농구 픽업게임을 더 편하게",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }, // 안드로이드가 폰 모양에 맞춰 잘라 쓰는 아이콘
    ],
  };
}
