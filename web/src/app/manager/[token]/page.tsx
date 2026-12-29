import type { Metadata } from "next";
import { Suspense } from "react";
import { ManagerPage } from "@/components/manager/ManagerPage";

// 주소에 있는 번호가 열쇠다. 검색에도, 다음에 여는 사이트에도 남기지 않는다.
export const metadata: Metadata = { title: "매니저 기록지 | 탭인", robots: { index: false, follow: false }, referrer: "no-referrer" };

async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ManagerPage key={token} token={token} />;
}
export default function Page({ params }: PageProps<"/manager/[token]">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
