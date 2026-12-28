import type { Metadata } from "next";
import { DocPage, Part } from "@/components/DocPage";
import { LevelBadge } from "@/components/LevelBadge";
import { LEVEL_STEPS, LEVELS, levelText } from "@/lib/card";

export const metadata: Metadata = { alternates: { canonical: "/level" }, title: "레벨 안내 | 탭인" };

export default function Page() {
  return (
    <DocPage title="탭인 레벨" lead="비슷한 사람끼리 재미있게 뛰려고 나눠요. 1부로 갈수록 높고, 가장 위는 엘리트예요.">
      {LEVELS.map((level) => (
        <ul key={level} className="mt-9 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4">
          {LEVEL_STEPS.filter((s) => s.level === level).map((s) => (
            <li key={s.division}>
              <LevelBadge level={s.level} division={s.division} className="w-[92px]" />
              <p className="mt-2 text-[17px] font-bold">{levelText(s)}</p>
              <p className="text-[15px] leading-snug font-medium text-[#6B7684]">{s.text}</p>
            </li>
          ))}
        </ul>
      ))}
      <Part title="어떻게 정해지나요">
        <li>처음에는 내 모습과 가장 가까운 레벨을 직접 골라요</li>
        <li>픽업게임에서 세 번 뛰고 나면 운영자가 코트에서 본 모습으로 맞춰 드려요</li>
        <li>한마디나 가장 빛난 사람으로 뽑힌 횟수는 레벨에 들어가지 않아요</li>
      </Part>
    </DocPage>
  );
}
