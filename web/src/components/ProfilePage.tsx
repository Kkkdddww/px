"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { levelText, radarPoint, STATS, type Card, type Stats } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { clock, loadProfile, placeText, playStyle, PRAISE_TEXT, seasonOf, shortDay, sumUp, type Profile } from "@/lib/match";
import { Count } from "./MatchAfter";
import { Failed, Loading, sub, TabPage } from "./MatchUi";
import { Radar } from "./PlayerCard";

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
    <TabPage active="me" title="내 프로필" gray>
      {state === null ? <Loading /> : state === "failed" ? <Failed /> : <Body {...state} />}
    </TabPage>
  );
}

function Body({ profile, card }: { profile: Profile | null; card: Card | null }) {
  const [now] = useState(() => Date.now());
  const [all, setAll] = useState(false);
  const [more, setMore] = useState(false);
  const past = profile?.past ?? [];
  const season = seasonOf(now);
  const total = sumUp(past);
  const shown = all ? total : sumUp(past.filter((m) => Date.parse(m.starts_at) >= season.from));
  const name = profile?.name ?? card?.name;
  const level = profile?.level ?? card;
  const style = playStyle(total.stats, card?.position);

  return (
    <div className="-mx-2 mt-4 grid gap-3">
      <Block>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[24px] leading-snug font-extrabold tracking-[-0.7px]">{name ?? "아직 기록이 없어요"}</p>
            <p className={sub}>{style ?? (name ? "칭찬을 5번 받으면 별명이 생겨요" : "매치에서 뛰면 여기부터 채워져요")}</p>
          </div>
          {level && <p className="mt-1 shrink-0 rounded-full bg-t1 px-3.5 py-1.5 text-[14px] font-bold text-white">{levelText(level)}</p>}
        </div>
        <dl className="mt-6 grid grid-cols-4 text-center">
          <Stat label="매치" value={total.played} />
          <Stat label="MVP" value={total.mvps} />
          <Stat label="받은 칭찬" value={total.praises} />
          <Stat label="승률" value={total.winRate === null ? "–" : `${total.winRate}%`} />
        </dl>
        {total.played < 5 && <p className={`mt-4 text-center ${sub}`}>승률은 5번 뛰면 나와요</p>}
        <div className="mt-5 flex gap-2.5">
          <Link href={card ? "/me" : "/card/new"} className={small}>
            {card ? "내 카드 보기" : "농구 카드 만들기"}
          </Link>
          {!profile?.upcoming.length && (
            <Link href="/match" className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-brand text-[16px] font-bold text-white active:bg-brand-press">
              매치 보기
            </Link>
          )}
        </div>
      </Block>

      {!!profile?.upcoming.length && (
        <Block title="다가오는 매치">
          {profile.upcoming.map((m) => (
            <Line key={m.id} href={`/match/${m.id}`} title={`${shortDay(m.starts_at)} ${clock(m.starts_at)}`} text={placeText(m)}>
              <span className={m.my_status === "waiting" ? "text-[#B4531D]" : ""}>{MY_STATUS[m.my_status]}</span>
            </Line>
          ))}
        </Block>
      )}

      <Block>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-extrabold tracking-[-0.5px]">{all ? "지금까지 전체" : season.name}</h2>
            <p className="text-[14px] font-medium text-[#6B7684]">{all ? `매치 ${shown.played}번` : season.range}</p>
          </div>
          <div className="flex shrink-0 rounded-xl bg-fill p-1" role="group" aria-label="기간">
            {[false, true].map((v) => (
              <button key={String(v)} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={`h-9 rounded-[9px] px-3.5 text-[14px] font-bold ${all === v ? "bg-white text-t1 shadow-[0_1px_4px_rgba(25,31,40,.12)]" : "text-[#6B7684]"}`}>
                {v ? "전체" : "시즌"}
              </button>
            ))}
          </div>
        </div>
      </Block>

      <Block title="플레이 스타일">
        <p className={`-mt-3 ${sub}`}>같이 뛴 사람이 칭찬하면 올라가요</p>
        <StyleChart stats={shown.stats} />
      </Block>

      <Block title="받은 칭찬">
        <ul>
          {shown.hearts.map((h) => (
            <li key={h.key} className="flex h-12 items-center justify-between text-[16px] font-semibold">
              <span className={h.count ? "" : "text-[#6B7684]"}>{PRAISE_TEXT[h.key]}</span>
              <Count>{h.count}번</Count>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="지난 매치">
        {past.length ? (
          (more ? past : past.slice(0, 5)).map((m) => (
            <Line key={m.id} href={`/match/${m.id}/after`} title={shortDay(m.starts_at)} text={m.place}>
              <span className={m.mvp ? "text-[#B4531D]" : ""}>
                {[m.mvp && "MVP", m.wins + m.losses > 0 && `${m.wins}승 ${m.losses}패`].filter(Boolean).join(" · ") || "뛰었어요"}
              </span>
            </Line>
          ))
        ) : (
          <p className="text-[16px] font-medium text-t2">첫 매치를 뛰면 여기에 쌓여요</p>
        )}
        {past.length > 5 && !more && (
          <button type="button" onClick={() => setMore(true)} className={`mt-3 w-full ${small}`}>
            더보기
          </button>
        )}
      </Block>

      <p className="px-4 pt-3 text-[14px] leading-relaxed font-medium text-[#6B7684]">
        아직 로그인이 없어서 기록은 이 브라우저에서만 보여요.{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          개인정보 처리방침
        </Link>
      </p>
    </div>
  );
}

const small = "flex h-12 flex-1 items-center justify-center rounded-2xl bg-fill text-[16px] font-bold text-t2";

function Block({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] bg-white p-5 sm:p-7">
      {title && <h2 className="mb-4 text-[19px] font-extrabold tracking-[-0.5px]">{title}</h2>}
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-[14px] font-medium text-[#6B7684]">{label}</dt>
      <dd className="text-[24px] leading-tight font-extrabold tracking-[-0.6px]">{value}</dd>
    </div>
  );
}

/** 오각형과 숫자. 가장 많이 받은 능력치를 꽉 찬 것으로 보고 나머지를 견준다. */
function StyleChart({ stats }: { stats: Stats }) {
  const max = Math.max(...stats);
  const shape = max ? (stats.map((v) => 0.5 + (v / max) * 4.5) as Stats) : null;
  return (
    <div className="mt-3 items-center gap-10 sm:grid sm:grid-cols-[260px_1fr]">
      <svg viewBox="0 0 260 236" className="mx-auto w-full max-w-[260px]" aria-hidden>
        <Radar cx={130} cy={124} r={84} stats={shape} ink="#191F28" shape="#F08A4B" grid={0.1} labels={false} />
        {STATS.map((s, i) => {
          const [x, y] = radarPoint(130, 124, 104, i);
          return (
            <text key={s} x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#4E5968">
              {s}
            </text>
          );
        })}
      </svg>
      <dl className="mt-4 grid gap-3.5 sm:mt-0">
        {STATS.map((s, i) => (
          <div key={s} className="grid grid-cols-[52px_1fr_36px] items-center gap-2 text-[16px]">
            <dt className="font-medium text-[#6B7684]">{s}</dt>
            <dd className="order-3 text-right font-extrabold">{stats[i]}</dd>
            <div className="h-2 overflow-hidden rounded-full bg-fill">
              <div className="h-full rounded-full bg-brand" style={{ width: `${max ? (stats[i] / max) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </dl>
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
