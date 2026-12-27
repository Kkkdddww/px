import type { Metadata } from "next";
import { ProfilePage } from "@/components/ProfilePage";

export const metadata: Metadata = { title: "MY | 탭인", robots: { index: false } };

export default function Page() {
  return <ProfilePage />;
}
