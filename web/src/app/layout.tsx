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

const DESCRIPTION = "포지션과 능력치를 골라 내 농구 카드를 만들어 보세요. 1분이면 돼요. 가입 없이 바로.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gotapin.kr"),
  title: "탭인 · 농구하면 카드 한 장은 있어야죠",
  description: DESCRIPTION,
  applicationName: "탭인",
  openGraph: {
    title: "농구하면 카드 한 장은 있어야죠",
    description: DESCRIPTION,
    siteName: "탭인",
    type: "website",
    images: [{ url: "/og/card/home", width: 1200, height: 630, alt: "탭인 농구 카드" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/card/home"] },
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
