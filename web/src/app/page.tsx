import type { Metadata } from "next";
import { MatchList } from "@/components/MatchList";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// 검색 결과에 사이트 이름이 "탭인"으로 나오게 한다.
const site = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "탭인", alternateName: ["TAPIN", "tapin"], url: `${SITE}/` });

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: site }} />
      <MatchList />
    </>
  );
}
