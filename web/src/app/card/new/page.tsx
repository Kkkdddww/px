import type { Metadata } from "next";
import { Suspense } from "react";
import { CardForm } from "@/components/CardForm";

export const metadata: Metadata = { title: "내 카드 만들기 · 탭인" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CardForm />
    </Suspense>
  );
}
