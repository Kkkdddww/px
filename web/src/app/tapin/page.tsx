"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { TapinFlow } from "@/components/TapinFlow";

/** 하단 탭 `탭인`(근처 코트 찾기) 또는 코트 시트의 `탭인`(?c={slug}). */
function FromQuery() {
  const slug = useSearchParams().get("c");
  return <TapinFlow slug={slug} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FromQuery />
    </Suspense>
  );
}
