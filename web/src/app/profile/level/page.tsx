import type { Metadata } from "next";
import { RoadPage } from "@/components/my/RoadPage";

export const metadata: Metadata = { title: "내 레벨 | 탭인", robots: { index: false } };

export default function Page() {
  return <RoadPage />;
}
