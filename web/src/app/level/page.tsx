import type { Metadata } from "next";
import { DocPage } from "@/components/DocPage";
import { LevelGuide } from "@/components/my/LevelGuide";

export const metadata: Metadata = { alternates: { canonical: "/level" }, title: "레벨 안내 | 탭인" };

export default function Page() {
  return (
    <DocPage title="탭인 레벨" lead="비슷한 사람끼리 재미있게 뛰려고 나눠요. 픽업에서 세 번 뛰면 내 레벨이 나와요.">
      <LevelGuide page />
    </DocPage>
  );
}
