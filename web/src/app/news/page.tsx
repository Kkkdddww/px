import type { Metadata } from "next";
import { NewsPage } from "@/components/NewsPage";

export const metadata: Metadata = { alternates: { canonical: "/news" }, title: "공지사항 | 탭인", description: "탭인의 새 소식을 알려 드려요." };

export default function Page() {
  return <NewsPage />;
}
