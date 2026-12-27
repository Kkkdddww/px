import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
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

const DESCRIPTION = "혼자 와도 팀이 있는 농구 매치. 가까운 한 자리를 골라 바로 신청하세요.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gotapin.kr"),
  title: "탭인 · 한 자리로 시작해, 한 시즌이 돼요",
  description: DESCRIPTION,
  applicationName: "탭인",
  openGraph: {
    title: "한 자리로 시작해, 한 시즌이 돼요",
    description: DESCRIPTION,
    siteName: "탭인",
    type: "website",
    images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: "한 자리로 시작해, 한 시즌이 돼요" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/og.jpg"] },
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
