import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "탭인 · 지금 가면 게임 되는 코트",
    short_name: "탭인",
    description: "야외 농구 코트에 지금 가면 게임이 되는지 지도로 확인하세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    // TODO(2주차): 앱 아이콘 192/512 png 추가
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
