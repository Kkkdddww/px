"use client";

import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Home } from "@/components/Home";
import { TapinFlow } from "@/components/TapinFlow";

/**
 * 코트 주소 /c/{slug}.
 * - 공유 링크: 지도에서 이 코트 시트를 연다 (4주차에 공유 랜딩으로 다듬는다).
 * - 코트 QR: ?k={비밀 키}가 있으면 GPS 없이 바로 탭인.
 */
function Entry() {
  const { slug } = useParams<{ slug: string }>();
  const k = useSearchParams().get("k");
  return k ? <TapinFlow slug={slug} qrKey={k} /> : <Home openSlug={slug} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Entry />
    </Suspense>
  );
}
