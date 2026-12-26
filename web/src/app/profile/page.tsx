import type { Metadata } from "next";
import { ProfilePage } from "@/components/ProfilePage";

export const metadata: Metadata = { title: "내 프로필 · 탭인" };

export default function Page() {
  return <ProfilePage />;
}
