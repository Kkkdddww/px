import type { Metadata } from "next";
import { PastPage } from "@/components/my/PastPage";

export const metadata: Metadata = { title: "지난 픽업 | 탭인", robots: { index: false } };

export default function Page() {
  return <PastPage />;
}
