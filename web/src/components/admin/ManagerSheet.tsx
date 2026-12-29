"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { managerText, managerToken } from "@/lib/admin";
import { errorText, type Match } from "@/lib/match";
import { cta, ctaGray, sub } from "../MatchUi";
import { Sheet } from "../Sheet";

/** 매니저가 로그인 없이 여는 기록지의 링크. 끝난 픽업에서는 운영자가 기록을 고치러 들어간다. */
export function ManagerSheet({ match, copy, onClose }: { match: Match; copy: (text: string, done: string) => void; onClose: () => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const done = match.status === "done";

  const fail = (e: unknown) => {
    console.error("매니저 링크 실패:", e);
    setNote(errorText(e));
  };
  useEffect(() => {
    managerToken(match.id).then(setToken, fail);
  }, [match.id]);
  const renew = () =>
    managerToken(match.id, true).then((next) => {
      setToken(next);
      setAsking(false);
      setNote("새 링크를 만들었어요. 매니저에게 다시 보내 주세요.");
    }, fail);

  const send = (
    <button type="button" disabled={!token} onClick={() => copy(managerText(match, `${location.origin}/manager/${token}`), "보낼 문자를 복사했어요")} className={done ? ctaGray : cta}>
      매니저에게 보낼 문자 복사
    </button>
  );
  return (
    <Sheet label="기록지" onClose={onClose}>
      <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">{done ? "기록 고치기" : "매니저 링크"}</h2>
      <p className="mt-2 text-[16px] font-medium text-t2">
        {done ? "기록지에서 경기를 고르면 고칠 수 있어요. 고치면 평점과 레벨도 다시 계산돼요." : "로그인 없이 열리는 오늘의 기록지예요. 시작 3시간 전부터 다음 날까지 쓸 수 있고, 온 사람의 이름과 번호만 보여요."}
      </p>
      <div className="mt-6 grid gap-2.5">
        {!done && send}
        <Link href={token ? `/manager/${token}` : "#"} aria-disabled={!token} className={`${done ? cta : ctaGray} aria-disabled:pointer-events-none aria-disabled:opacity-50`}>
          기록지 열기
        </Link>
        {done && send}
      </div>
      {asking ? (
        <p className={`mt-3 ${sub}`}>
          앞에 보낸 링크는 바로 닫혀요.{" "}
          <button type="button" onClick={renew} className="h-11 px-1 font-bold text-[#D04545]">
            새로 만들기
          </button>
        </p>
      ) : (
        <button type="button" disabled={!token} onClick={() => setAsking(true)} className="mt-3 h-11 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
          다른 매니저로 바뀌었어요
        </button>
      )}
      <p role="status" className="min-h-6 text-[15px] font-semibold text-[#B4531D]">
        {note}
      </p>
    </Sheet>
  );
}
