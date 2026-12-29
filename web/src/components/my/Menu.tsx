"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteAccount, logout } from "@/lib/login";
import { useLogin } from "../Login";
import { Go } from "../Icon";
import { ctaGray, useToast } from "../MatchUi";
import { Sheet } from "../Sheet";
import { LevelGuide } from "./LevelGuide";
import css from "./my.module.css";
import { whoAmI, type Mine } from "./useMine";

/** MY 오른쪽 위에서 여는 메뉴. 레벨 안내와 탈퇴 확인은 같은 창에서 이어진다. */
export function Menu({ mine, coupons, level, onClose }: { mine: Mine; coupons: number; level: number; onClose: () => void }) {
  const login = useLogin();
  const [view, setView] = useState<"list" | "guide" | "leave">("list");
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();
  const { card, profile } = mine;

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      location.replace("/"); // 새로 열어야 앞 사람의 기록이 사라진다
    } catch (e) {
      console.error("계정 처리 실패:", e);
      const code = e instanceof Error ? e.message : "";
      say(
        code === "has_match"
          ? "신청한 픽업이나 돌려받을 돈이 있어요. 끝난 뒤에 탈퇴할 수 있어요."
          : code === "admin_account"
            ? "운영자 계정은 여기서 탈퇴할 수 없어요"
            : "처리하지 못했어요. 다시 시도해 주세요.",
      );
      setBusy(false);
      setView("list");
    }
  };

  if (view === "guide")
    return (
      <Sheet tall label="레벨 안내" onClose={onClose}>
        <LevelGuide level={level} own={whoAmI(mine).level} />
      </Sheet>
    );
  if (view === "leave")
    return (
      <Sheet label="탈퇴하기" onClose={onClose}>
        <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">탈퇴할까요?</h2>
        <p className="mt-2 text-[16px] font-medium text-t2">농구 카드가 지워지고 내 기록을 다시 볼 수 없어요. 되돌릴 수 없어요.</p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => setView("list")} className={ctaGray}>
            그대로 둘게요
          </button>
          <button type="button" disabled={busy} onClick={() => run(deleteAccount)} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-50">
            탈퇴할게요
          </button>
        </div>
      </Sheet>
    );

  const go = (href: string, name: string, count?: string, onClick?: () => void) => (
    <li>
      <Link href={href} onClick={onClick}>
        {name}
        {count && <span>{count}</span>}
        <Go />
      </Link>
    </li>
  );
  return (
    <Sheet tall label="메뉴" onClose={onClose}>
      <ul className={css.list}>
        {go("/coupons", "쿠폰", coupons ? `${coupons}장` : undefined)}
        {card ? go("/me", "농구 카드") : go("/card/new", "농구 카드 만들기")}
        {!!profile?.past.length && go("/profile/seasons", "지난 픽업")}
        <li>
          <button type="button" onClick={() => setView("guide")}>
            레벨 안내
            <Go />
          </button>
        </li>
        {go("/map", "우리 동네 농구인")}
        {go("/faq", "자주 묻는 질문")}
        {go("/refund", "환불 규칙")}
        {(card || profile?.intro) && go(card ? "/card/new?edit=1" : "/start?next=/profile&edit=1", "내 정보 바꾸기", undefined, onClose)}
        {login?.on && (
          <li>
            <button type="button" disabled={busy} onClick={() => run(logout)}>
              로그아웃
              <Go />
            </button>
          </li>
        )}
      </ul>
      {login && (
        <div className={css.out}>
          <p>{login.on ? (login.name ? `카카오 ${login.name}님으로 로그인했어요` : "카카오로 로그인했어요") : "기록은 이 브라우저에서만 보여요"}</p>
          {login.on && (
            <button type="button" disabled={busy} onClick={() => setView("leave")}>
              탈퇴하기
            </button>
          )}
        </div>
      )}
      {toast}
    </Sheet>
  );
}
