import type { Metadata } from "next";
import { LoginPage } from "@/components/Login";

export const metadata: Metadata = { title: "로그인 | 탭인", robots: { index: false }, referrer: "no-referrer" };

export default function Page() {
  return <LoginPage />;
}
