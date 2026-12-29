import type { Metadata } from "next";
import { MyPage } from "@/components/my/MyPage";

export const metadata: Metadata = { title: "MY | 탭인", robots: { index: false } };

export default function Page() {
  return <MyPage />;
}
