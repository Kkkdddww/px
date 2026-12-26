import type { Metadata } from "next";
import { MatchWeek } from "@/components/MatchWeek";

const title = "이번 주 매치 · 탭인";
const description = "언제 뛰고 싶어요? 많이 모인 시간부터 농구 매치를 열어요.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "/match", siteName: "탭인", type: "website", images: [{ url: "/brand/about.png", width: 1200, height: 630 }] },
};

export default function Page() {
  return <MatchWeek />;
}
