import Link from "next/link";
import { TabBar } from "./TabBar";

/** 1주차 자리 표시 화면. 실제 화면은 docs/tapin-launch-plan.md 3장 주차에 만든다. */
export function ComingSoon({
  title,
  week,
  children,
  tab,
}: {
  title: string;
  week: string;
  children?: React.ReactNode;
  tab: "tapin" | "me";
}) {
  return (
    <main className="mx-auto min-h-dvh max-w-[480px] px-6 pt-[max(24px,env(safe-area-inset-top))] pb-32">
      <h1 className="mt-6 text-[26px] font-extrabold tracking-[-0.7px]">{title}</h1>
      <p className="mt-3 text-[15px] font-medium text-t2">{week}에 만들 화면이에요.</p>
      {children}
      <Link href="/" className="mt-8 inline-block text-sm font-semibold text-t3 underline underline-offset-4">
        지도로 돌아가기
      </Link>
      <TabBar active={tab} />
    </main>
  );
}
