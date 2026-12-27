import type { Metadata } from "next";
import { MyCard } from "@/components/MyCard";

export const metadata: Metadata = { title: "내 카드 | 탭인", robots: { index: false } };

export default function Page() {
  return <MyCard />;
}
