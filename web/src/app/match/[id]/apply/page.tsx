import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchApply } from "@/components/MatchApply";

export const metadata: Metadata = { title: "매치 신청 · 탭인", robots: { index: false, follow: false } };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <MatchApply id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/match/[id]/apply">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
