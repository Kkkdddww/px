import type { Metadata } from "next";
import { InfoPage } from "@/components/ProfilePage";

export const metadata: Metadata = { title: "내 정보 · 탭인" };

export default function Page() {
  return <InfoPage />;
}
