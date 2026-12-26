import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchAfter } from "@/components/MatchAfter";

export const metadata: Metadata = { title: "매치 결과 · 탭인", robots: { index: false, follow: false } };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <MatchAfter id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/match/[id]/after">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
