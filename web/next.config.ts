import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 매치 목록이 첫 화면이 됐다. 예전에 보낸 /match 링크도 열리게 한다.
  redirects: async () => [
    { source: "/match", destination: "/", permanent: false },
    { source: "/profile/info", destination: "/profile", permanent: false }, // MY 한 화면으로 합쳤다
  ],
  // 카카오톡·메신저 미리보기 봇은 JS를 실행하지 않는다 → 메타 태그를 <head>에 바로 넣는다.
  htmlLimitedBots:
    /kakaotalk-scrap|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|TelegramBot|bingbot/i,
  // OG 이미지용 한글 글꼴(서버에서 파일로 읽음)을 배포에 포함한다.
  outputFileTracingIncludes: {
    "/og/[slug]": ["./assets/og/*.ttf"],
    "/og/card/[slug]": ["./assets/og/*.ttf"],
    "/og/story/[slug]": ["./assets/og/*.ttf"],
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
