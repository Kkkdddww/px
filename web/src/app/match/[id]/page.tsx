import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchDetail } from "@/components/MatchDetail";
import { clock, feeText, loadMatch, longDay, placeText } from "@/lib/match";

/** 매치 주소 /match/{id}. 카톡 미리보기에 날짜와 장소가 나온다. */
export async function generateMetadata({ params }: PageProps<"/match/[id]">): Promise<Metadata> {
  const m = await loadMatch((await params).id).catch(() => null);
  if (!m) return { title: "농구 픽업게임 | 탭인" };
  const title = `${longDay(m.starts_at)} ${clock(m.starts_at)} 농구 픽업게임`;
  const description = `${placeText(m)} · ${feeText(m.fee)}`;
  return {
    title: `${title} | 탭인`,
    description,
    openGraph: { title, description, url: `/match/${m.id}`, siteName: "탭인", type: "website", images: [{ url: "/brand/share.jpg", width: 1200, height: 630 }] },
  };
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <MatchDetail id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/match/[id]">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
