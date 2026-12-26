import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SharedCard } from "@/components/SharedCard";
import { cardHeadline, cardSummary, cardVersion } from "@/lib/card";
import { loadCard } from "@/lib/cards";

/** 카드 주소 /p/{slug}. 카톡으로 받은 사람이 보는 화면. */
export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const card = await loadCard(slug).catch(() => null);
  // 링크를 받은 사람만 보는 화면이므로 검색에는 나오지 않게 한다.
  const robots = { index: false, follow: false };
  if (!card) return { title: "농구 카드 · 탭인", robots };
  const title = cardHeadline(card);
  const description = cardSummary(card);
  const image = { url: `/og/card/${slug}?v=${cardVersion(card)}`, width: 1200, height: 630, alt: title };
  return {
    title: `${title} · 탭인`,
    description,
    robots,
    openGraph: { title, description, url: `/p/${slug}`, siteName: "탭인", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const card = await loadCard(slug).then(
    (c) => c ?? ("none" as const),
    (e: unknown) => {
      console.error("카드 불러오기 실패:", e);
      return "error" as const;
    },
  );
  return <SharedCard slug={slug} card={card} />;
}

export default function Page({ params }: PageProps<"/p/[slug]">) {
  return (
    <main className="min-h-dvh bg-t1">
      <Suspense fallback={null}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
