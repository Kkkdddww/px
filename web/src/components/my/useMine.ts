"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { POSITION_LABEL, type Card, type LevelStep } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { loadLogin, loginUrl, moveRecords } from "@/lib/login";
import { INTRO_POSITIONS, loadProfile, type Profile } from "@/lib/match";

export interface Mine {
  profile: Profile | null;
  card: Card | null;
  /** 불러온 시각 */
  now: number;
}
let kept: Mine | null = null;

/** 내 기록과 카드. 로그인하지 않았으면 로그인 창으로 보낸다. MY 안에서 오갈 때는 앞에서 본 것을 먼저 보여 주고 새로 불러온다. */
export function useMine(next: string): Mine | "failed" | null {
  const router = useRouter();
  const [state, setState] = useState<Mine | "failed" | null>(kept);
  useEffect(() => {
    let on = true;
    const load = async () => {
      const login = await loadLogin().catch((e: unknown) => console.error("로그인 확인 실패:", e));
      if (login && login.ready && !login.on) return router.replace(loginUrl(next));
      // 로그인할 때 못 옮긴 기록이 있으면 다시 옮긴다
      await moveRecords().catch((e: unknown) => console.error("기록 옮기기 실패:", e));
      const [profile, card] = await Promise.all([loadProfile(), loadMyCard()]);
      kept = { profile, card, now: Date.now() };
      if (on) setState(kept);
    };
    load().catch((e: unknown) => {
      console.error("내 기록 불러오기 실패:", e);
      if (on) setState((s) => s ?? "failed");
    });
    return () => {
      on = false;
    };
  }, [next, router]);
  return state;
}

/** 처음 답한 것보다 나중에 만든 농구 카드를 먼저 쓴다. level은 내가 고른 레벨이고, 뛰어서 나온 레벨이 아니다. */
export function whoAmI({ profile, card }: Mine) {
  const intro = profile?.intro;
  const said: LevelStep | null = intro?.level && intro.division ? { level: intro.level, division: intro.division } : null;
  return {
    name: card?.name ?? intro?.name ?? profile?.name ?? "내 기록",
    level: card ? { level: card.level, division: card.division } : said,
    position: card ? POSITION_LABEL[card.position] : intro?.position ? INTRO_POSITIONS[intro.position] : null,
  };
}

const read = (key: string): number | null => {
  try {
    const n = parseInt(localStorage.getItem(key) ?? "");
    return n >= 0 ? n : null;
  } catch {
    return null;
  }
};
/** 이 화면에서 이미 본 기록의 수. 새로 쌓인 날만 한 번 움직이게 한다. 처음 보는 폰에서는 마지막 하루만 새것으로 친다. */
export function useSeen(key: string, count: number): number {
  const [seen, setSeen] = useState(() => read(key) ?? Math.max(0, count - 1));
  useEffect(() => {
    try {
      localStorage.setItem(key, String(count));
    } catch {}
    return () => setSeen(count); // 다른 화면에 갔다 오면 다시 움직이지 않는다
  }, [key, count]);
  return Math.min(seen, count);
}
