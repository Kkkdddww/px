import type { Metadata } from "next";
import { Home } from "@/components/Home";

export const metadata: Metadata = {
  alternates: { canonical: "/courts" },
  title: "농구 코트 지도 | 탭인",
  description: "야외 농구 코트에 지금 가면 게임이 되는지 지도로 확인하세요.",
};

export default function Page() {
  return <Home />;
}
