"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { levelText, type Card } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { clock, loadProfile, placeText, shortDay, type Profile } from "@/lib/match";
import { cta, ctaGray, Failed, Loading, Notice, sub, TabPage } from "./MatchUi";

const MY_STATUS = { waiting: "입금 전", sent: "입금 확인 중", paid: "신청함" } as const;

export function ProfilePage() {
  const [state, setState] = useState<{ profile: Profile | null; card: Card | null } | "failed" | null>(null);

  useEffect(() => {
    Promise.all([loadProfile(), loadMyCard()])
      .then(([profile, card]) => setState({ profile, card }))
      .catch((e: unknown) => {
        console.error("프로필 불러오기 실패:", e);
        setState("failed");
      });
  }, []);

  return (
    <TabPage active="me" title="내 프로필" action={state && state !== "failed" && state.card && <CardLink />}>
      {state === null ? <Loading /> : state === "failed" ? <Failed /> : <Body {...state} />}
    </TabPage>
  );
}

const CardLink = () => (
  <Link href="/me" className="-mr-2 p-2 text-[15px] font-bold text-[#6B7684]">
    내 카드 보기
  </Link>
);

function Body({ profile, card }: { profile: Profile | null; card: Card | null }) {
  const name = profile?.name ?? card?.name;
  if (!name)
    return (
      <Notice title="아직 기록이 없어요" text="매치에서 뛰면 여기에 쌓여요">
        <Link href="/match" className={cta}>
          매치 보기
        </Link>
        <Link href="/card/new" className={ctaGray}>
          농구 카드 만들기
        </Link>
      </Notice>
    );

  const played = profile?.played ?? 0;
  const level = profile?.level ?? card;
  return (
    <>
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <p className="text-[18px] font-bold">{name}</p>
          {card && (
            <div className="hidden md:block">
              <CardLink />
            </div>
          )}
        </div>
        {level ? (
          <>
            <p className="mt-0.5 text-[38px] leading-tight font-extrabold tracking-[-1.6px]">{levelText(level)}</p>
            <p className={`mt-1 ${sub}`}>{profile?.level ? "실제 매치를 보고 맞춘 레벨이에요" : "내가 고른 레벨이에요. 3번 뛰면 매치를 보고 맞춰요."}</p>
          </>
        ) : (
          <Link href="/card/new" className="mt-2 inline-block text-[16px] font-bold text-[#B4531D] underline underline-offset-4">
            농구 카드 만들고 레벨 고르기
          </Link>
        )}
        <dl className="mt-7 grid grid-cols-3">
          <Stat label="매치" value={`${played}번`} />
          <Stat label="승률" value={profile?.win_rate == null ? "–" : `${profile.win_rate}%`} />
          <Stat label="MVP" value={`${profile?.mvps ?? 0}번`} />
        </dl>
        {played > 0 && played < 5 && <p className={`mt-3 ${sub}`}>승률은 5번 뛰면 나와요</p>}
        {!!profile?.likes && <p className="mt-5 text-[16px] font-bold text-t2">{profile.likes}명이 또 같이 뛰고 싶대요</p>}
      </section>

      {!!profile?.upcoming.length && (
        <section className="mt-7 border-t border-line pt-6">
          <h2 className="text-[15px] font-bold text-[#6B7684]">다가오는 매치</h2>
          {profile.upcoming.map((m) => (
            <Line key={m.id} href={`/match/${m.id}`} title={`${shortDay(m.starts_at)} ${clock(m.starts_at)}`} text={placeText(m)}>
              <span className={m.my_status === "waiting" ? "text-[#B4531D]" : ""}>{MY_STATUS[m.my_status]}</span>
            </Line>
          ))}
        </section>
      )}

      <section className="mt-7 border-t border-line pt-6">
        <h2 className="text-[15px] font-bold text-[#6B7684]">지난 매치</h2>
        {profile?.past.length ? (
          profile.past.map((m) => (
            <Line key={m.id} href={`/match/${m.id}/after`} title={shortDay(m.starts_at)} text={m.place}>
              <span className={m.mvp ? "text-[#B4531D]" : ""}>
                {[m.mvp && "MVP", m.wins + m.losses > 0 && `${m.wins}승 ${m.losses}패`].filter(Boolean).join(" · ") || "뛰었어요"}
              </span>
            </Line>
          ))
        ) : (
          <div className="mt-3">
            <p className="text-[16px] font-medium text-t2">첫 매치를 뛰면 여기에 쌓여요</p>
            <Link href="/match" className={`mt-5 ${ctaGray}`}>
              매치 보기
            </Link>
          </div>
        )}
      </section>
      <p className="mt-10 text-[14px] leading-relaxed font-medium text-[#6B7684]">
        아직 로그인이 없어서 기록은 이 브라우저에서만 보여요.{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          개인정보 처리방침
        </Link>
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[14px] font-medium text-[#6B7684]">{label}</dt>
      <dd className="text-[26px] leading-tight font-extrabold tracking-[-0.6px]">{value}</dd>
    </div>
  );
}

function Line({ href, title, text, children }: { href: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-4 py-3">
      <span>
        <span className="block text-[17px] font-bold">{title}</span>
        <span className="block text-[14px] font-medium text-[#6B7684]">{text}</span>
      </span>
      <span className="shrink-0 text-[16px] font-bold text-t2">{children}</span>
    </Link>
  );
}
