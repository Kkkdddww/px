import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "탭인 · 농구 매치",
    short_name: "탭인",
    description: "혼자 와도 팀이 있는 농구 매치",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    // TODO(2주차): 앱 아이콘 192/512 png 추가
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
