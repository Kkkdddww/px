import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { liveStatus, loadCourt } from "@/lib/courts";
import { SHARE_HEADLINE, statusLine } from "@/lib/share";
import { CourtEntry } from "./CourtEntry";

/**
 * 코트 주소 /c/{slug}.
 * - 공유 링크(카톡): 공유 랜딩. 미리보기 이미지는 /og/{slug}.
 * - 코트 QR: ?k={비밀 키}가 있으면 GPS 없이 바로 탭인.
 */
export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const court = await loadCourt(slug).catch(() => null);
  if (!court) return { title: "탭인" };
  const now = new Date();
  const status = liveStatus(court, now);
  const title = `${court.name} · ${SHARE_HEADLINE[status.state]}`;
  const description = `${statusLine(court.live?.headcount ?? null, status)} · 탭인에서 지금 코트 상황 보기`;
  // 미리보기 앱이 이미지 주소별로 캐시하므로 분 단위로 바꾼다.
  const image = { url: `/og/${slug}?t=${Math.floor(now.getTime() / 60_000)}`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    openGraph: { title, description, url: `/c/${slug}`, siteName: "탭인", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

// 메타데이터가 요청마다 바뀐다는 표시 (본문은 정적 껍데기로 먼저 보낸다).
async function Connection() {
  await connection();
  return null;
}

export default function Page() {
  return (
    <>
      <Suspense fallback={null}>
        <CourtEntry />
      </Suspense>
      <Suspense fallback={null}>
        <Connection />
      </Suspense>
    </>
  );
}
