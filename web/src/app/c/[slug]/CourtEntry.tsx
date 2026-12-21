"use client";

import { useParams, useSearchParams } from "next/navigation";
import { CourtLanding } from "@/components/CourtLanding";
import { TapinFlow } from "@/components/TapinFlow";

export function CourtEntry() {
  const { slug } = useParams<{ slug: string }>();
  const k = useSearchParams().get("k");
  return k ? <TapinFlow slug={slug} qrKey={k} /> : <CourtLanding slug={slug} />;
}
