import type { Metadata } from "next";
import { Intro } from "@/components/Intro";

export const metadata: Metadata = { title: "시작하기 · 탭인", robots: { index: false } };

export default function Page() {
  return <Intro />;
}
