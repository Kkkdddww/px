import type { Metadata } from "next";
import { EarlyForm } from "@/components/EarlyForm";

const title = "탭인 픽업 알림 받기";
const description = "원하는 시간과 동네를 고르면 농구 픽업게임이 열릴 때 문자로 알려 드려요";
export const metadata: Metadata = {
  alternates: { canonical: "/season" },
  title: `${title} | 탭인`,
  description,
  openGraph: { title, description, images: [{ url: "/brand/share.jpg", width: 1200, height: 630, alt: "ONE GAME. YOUR LEGACY. 탭인" }] },
};

export default function Page() {
  return <EarlyForm />;
}
