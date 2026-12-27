import type { Metadata } from "next";
import Link from "next/link";
import { cta, Notice, StepPage } from "@/components/MatchUi";

export const metadata: Metadata = { title: "없는 화면이에요 | 탭인" };

export default function NotFound() {
  return (
    <StepPage back="/">
      <Notice title="없는 화면이에요" text="주소가 바뀌었거나 지워졌어요">
        <Link href="/" className={cta}>
          처음 화면으로
        </Link>
      </Notice>
    </StepPage>
  );
}
