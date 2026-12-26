import type { Metadata } from "next";
import { MatchList } from "@/components/MatchList";

const title = "농구 매치 · 탭인";
const description = "혼자 와도 돼요. 날짜를 고르고 바로 신청하세요.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "/match", siteName: "탭인", type: "website", images: [{ url: "/brand/about.png", width: 1200, height: 630 }] },
};

export default function Page() {
  return <MatchList />;
}
