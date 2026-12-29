import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITE } from "@/lib/site";
import "./globals.css";

const paperlogy = localFont({
  src: [
    { path: "./fonts/Paperlogy-4Regular.woff2", weight: "400" },
    { path: "./fonts/Paperlogy-5Medium.woff2", weight: "500" },
    { path: "./fonts/Paperlogy-6SemiBold.woff2", weight: "600" },
    { path: "./fonts/Paperlogy-7Bold.woff2", weight: "700" },
    { path: "./fonts/Paperlogy-8ExtraBold.woff2", weight: "800" },
  ],
  variable: "--font-paperlogy",
  display: "swap",
});

const TITLE = "탭인 | 농구 픽업게임 소셜 플랫폼";
const DESCRIPTION = "농구 픽업게임을 더 편하게, 탭인. 시간, 체육관, 수준, 참가비를 한눈에 보고 한 자리만 신청하세요.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "탭인",
  // 구글 서치콘솔과 네이버 서치어드바이저 주인 확인. 지우면 확인이 풀린다.
  verification: {
    google: "FlVlR_Y37dYxwmplBBJ-g9lTYIvmv5WW6rxTpoFkVt0",
    other: { "naver-site-verification": "36ff00b55550d16205d5b1feb72cc69a2ca534eb" },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "탭인",
    type: "website",
    images: [{ url: "/brand/share.jpg", width: 1200, height: 630, alt: "ONE GAME. YOUR LEGACY. 탭인" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/share.jpg"] },
  appleWebApp: { capable: true, title: "탭인", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${paperlogy.variable} h-full`}>
      <body className="h-full font-sans">{children}</body>
    </html>
  );
}
