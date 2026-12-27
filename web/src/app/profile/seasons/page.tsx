import type { Metadata } from "next";
import { SeasonsPage } from "@/components/ProfilePage";

export const metadata: Metadata = { title: "지난 시즌 · 탭인" };

export default function Page() {
  return <SeasonsPage />;
}
