import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/AdminGate";

export const metadata: Metadata = { title: "매치 관리 · 탭인", robots: { index: false, follow: false } };

export default function Layout({ children }: LayoutProps<"/admin">) {
  return <AdminGate>{children}</AdminGate>;
}
