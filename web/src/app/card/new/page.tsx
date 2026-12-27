import type { Metadata } from "next";
import { Suspense } from "react";
import { CardForm } from "@/components/CardForm";

const title = "농구하면 카드 한 장은 있어야죠";
const description = "포지션과 능력치를 골라 내 농구 카드를 만들어 보세요. 1분이면 돼요.";
const image = { url: "/og/card/home", width: 1200, height: 630, alt: "탭인 농구 카드" };

export const metadata: Metadata = {
  title: "내 카드 만들기 | 탭인",
  description,
  openGraph: { title, description, url: "/card/new", siteName: "탭인", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CardForm />
    </Suspense>
  );
}
