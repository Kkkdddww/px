"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gymsDue, loadHome, signOut, type AdminHomeData, type AdminMatchRow } from "@/lib/admin";
import { clock, placeText, shortDay } from "@/lib/match";
import { cta, Failed, Loading, Notice } from "../MatchUi";

export function AdminHome() {
  const [data, setData] = useState<{ home: AdminHomeData; now: number } | "failed" | null>(null);
  const [gyms, setGyms] = useState(0);
  useEffect(() => {
    gymsDue().then(setGyms);
    loadHome()
      .then((home) => setData({ home, now: Date.now() }))
      .catch((e: unknown) => {
        console.error("매치 관리 불러오기 실패:", e);
        setData("failed");
      });
  }, []);

  return (
    <main className="mx-auto min-h-dvh max-w-[560px] bg-white px-5 pt-[max(20px,env(safe-area-inset-top))] pb-16">
      <header className="flex items-center justify-between">
        <h1 className="text-[28px] font-extrabold tracking-[-0.9px]">픽업 관리</h1>
        <Link href="/admin/new" className="flex h-11 items-center rounded-[14px] bg-t1 px-4 text-[16px] font-bold text-white">
          올리기
        </Link>
      </header>
      {gyms > 0 && (
        <Link href="/admin/courts" className="mt-2 inline-block py-2 text-[16px] font-bold text-[#B4531D]">
          오늘 챙길 코트 {gyms}곳
        </Link>
      )}
      {data === null ? <Loading /> : data === "failed" ? <Failed /> : <List {...data} />}
    </main>
  );
}

function List({ home, now }: { home: AdminHomeData; now: number }) {
  const live = home.matches.filter((m) => m.status === "open" || m.status === "confirmed");
  const past = home.matches.filter((m) => m.status === "done" || m.status === "canceled").reverse();
  return (
    <>
      {!home.account && (
        <Link href="/admin/settings" className="mt-5 block rounded-2xl bg-brand-tint p-4 text-[16px] font-bold text-[#B4531D]">
          먼저 입금받을 계좌와 체육관을 넣어 주세요
        </Link>
      )}
      {live.length ? (
        <div className="mt-3 divide-y divide-line">
          {live.map((m) => (
            <Item key={m.id} m={m} now={now} />
          ))}
        </div>
      ) : (
        home.account && (
          <Notice title="올린 픽업이 없어요">
            <Link href="/admin/new" className={cta}>
              픽업 올리기
            </Link>
          </Notice>
        )
      )}
      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[15px] font-bold text-[#6B7684]">지난 픽업</h2>
          <div className="divide-y divide-line">
            {past.map((m) => (
              <Item key={m.id} m={m} now={now} />
            ))}
          </div>
        </section>
      )}
      <nav className="mt-10 flex gap-5 text-[15px] font-semibold text-[#6B7684]">
        <Link href="/admin/courts" className="py-2 underline underline-offset-4">
          코트
        </Link>
        <Link href="/admin/early" className="py-2 underline underline-offset-4">
          알림 신청
        </Link>
        <Link href="/admin/settings" className="py-2 underline underline-offset-4">
          계좌와 체육관
        </Link>
        <button type="button" onClick={() => signOut().finally(() => location.reload())} className="py-2 underline underline-offset-4">
          로그아웃
        </button>
      </nav>
    </>
  );
}

function Item({ m, now }: { m: AdminMatchRow; now: number }) {
  const need = m.min_paid - m.paid;
  // 지금 해야 할 일을 오른쪽에 하나만 보여 준다.
  const [text, hot] =
    m.refunds > 0
      ? [`환불 ${m.refunds}명`, true]
      : m.status === "canceled"
        ? ["취소됨", false]
        : m.status === "done"
          ? ["끝남", false]
          : Date.parse(m.starts_at) <= now
            ? ["기록하기", true]
            : m.sent > 0
              ? [`입금 확인 ${m.sent}명`, true]
              : m.status === "confirmed"
                ? ["확정", false]
                : need > 0
                  ? [`${need}명 더 필요`, true]
                  : ["코트 결제하기", true];
  return (
    <Link href={`/admin/${m.id}`} className="block py-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[18px] font-extrabold">
          {shortDay(m.starts_at)} {clock(m.starts_at)}
        </p>
        <p className={`shrink-0 text-[15px] font-bold ${hot ? "text-[#B4531D]" : "text-t2"}`}>{text}</p>
      </div>
      <p className="mt-0.5 text-[14px] font-medium text-[#6B7684]">
        {placeText(m)}
        {m.venue ? "" : ", 체육관 미정"}
      </p>
      <p className="mt-2 text-[16px] font-bold">
        {m.status === "canceled" ? "취소한 픽업" : `신청 ${m.joined}명 · 입금 ${m.paid}명`}
      </p>
    </Link>
  );
}
