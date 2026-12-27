import type { Metadata } from "next";
import { Suspense } from "react";
import { AreaPage } from "@/components/AreaPage";

const title = "우리 동네 농구인 | 탭인";
const description = "우리 동네에서 농구하는 사람을 포지션별로 보세요.";
const image = { url: "/og/card/home", width: 1200, height: 630, alt: "탭인 농구 카드" };

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
  openGraph: { title, description, url: "/map/area", siteName: "탭인", type: "website", images: [image] },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AreaPage />
    </Suspense>
  );
}
