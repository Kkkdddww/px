import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "탭인 · 농구 카드",
    short_name: "탭인",
    description: "포지션과 능력치를 골라 내 농구 카드를 만들어 보세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    // TODO(2주차): 앱 아이콘 192/512 png 추가
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
