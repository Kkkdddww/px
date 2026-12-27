"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { levelText, POSITION_LABEL, radarPoint, regionText, STATS, type Card, type Stats } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { bySeason, loadProfile, placeText, playStyle, PRAISE_TEXT, SKILL_PRAISES, seasonOf, shortDay, sumUp, timesText, whenText, type PastMatch, type Profile } from "@/lib/match";
import smile from "../../public/brand/smile.jpg";
import { Arrow, cta, ctaGray, Failed, ListRow, Loading, Notice, PhotoTop, Row, StepPage, sub, TabPage } from "./MatchUi";
import { Radar } from "./PlayerCard";

const MY_STATUS = { waiting: "입금 전", sent: "입금 확인 중", paid: "신청했어요" } as const;

interface Mine {
  profile: Profile | null;
  card: Card | null;
  /** 불러온 시각 */
  now: number;
}
function useMine() {
  const [state, setState] = useState<Mine | "failed" | null>(null);
  useEffect(() => {
    Promise.all([loadProfile(), loadMyCard()])
      .then(([profile, card]) => setState({ profile, card, now: Date.now() }))
      .catch((e: unknown) => {
        console.error("시즌 불러오기 실패:", e);
        setState("failed");
      });
  }, []);
  return state;
}

export function ProfilePage() {
  const state = useMine();
  if (state === null || state === "failed")
    return (
      <TabPage active="me" title="내 시즌">
        {state === null ? <Loading /> : <Failed />}
      </TabPage>
    );
  return (
    <TabPage active="me" bleed>
      <Season {...state} />
    </TabPage>
  );
}

function Season({ profile, card, now }: Mine) {
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(false);
  const all = profile?.past ?? [];
  const season = seasonOf(now);
  const past = all.filter((m) => Date.parse(m.starts_at) >= season.from);
  const shown = sumUp(past);
  const style = playStyle(sumUp(all).stats, card?.position);
  const name = profile?.name ?? card?.name;
  const level = profile?.level ?? card;
  const who = [name, level && levelText(level), card && POSITION_LABEL[card.position]].filter(Boolean).join(", ");
  const words = praiseList(past);

  return (
    <>
      <PhotoTop
        image={smile}
        eyebrow={who || undefined}
        title={
          <>
            이번 {season.word},
            <br />
            {past.length ? `${timesText(past.length)} 뛰었어요` : "첫 매치를 기다려요"}
          </>
        }
        top={
          <>
            {all.length > past.length && (
              <Link href="/profile/seasons" className="ml-auto py-2">
                지난 시즌
              </Link>
            )}
            <Link href="/profile/info" className={`py-2 ${all.length > past.length ? "" : "ml-auto"}`}>
              내 정보
            </Link>
          </>
        }
      />

      {!!profile?.upcoming.length && (
        <Section title="다가오는 매치">
          {profile.upcoming.map((m) => (
            <ListRow key={m.id} href={`/match/${m.id}`} title={whenText(m.starts_at, now)} badge={MY_STATUS[m.my_status]} hot name={placeText(m)} photo={m.venue?.photo_url ?? null} />
          ))}
        </Section>
      )}

      {past.length ? (
        <>
          <dl className="mt-4">
            <Row label="게임">{shown.wins + shown.losses ? `${shown.wins}승 ${shown.losses}패` : "기록이 없어요"}</Row>
            {shown.winRate !== null && <Row label="승률">{shown.winRate}%</Row>}
            <Row label="가장 빛난 사람">{shown.mvps ? `${shown.mvps}번` : "아직이에요"}</Row>
            {style && <Row label="플레이 스타일">{style}</Row>}
          </dl>

          <Section
            title="같이 뛴 사람들의 한마디"
            action={
              words.length > 0 && (
                <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={more15}>
                  {open ? "접기" : "모두 보기"}
                </button>
              )
            }
          >
            {words.length ? (
              <ul>
                {(open ? words : words.slice(0, 3)).map((w) => (
                  <li key={w.key} className="flex min-h-10 items-center justify-between text-[17px] font-semibold">
                    {PRAISE_TEXT[w.key]}
                    <span className="text-[#B4531D]">{w.count}번</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`py-1 ${sub}`}>아직 받은 한마디가 없어요</p>
            )}
            {open && (
              <>
                <StyleChart stats={shown.stats} />
                {!style && <p className={`mt-4 ${sub}`}>농구 한마디를 5번 받으면 플레이 스타일이 정해져요</p>}
              </>
            )}
          </Section>

          <Section
            title={`이번 ${season.word}`}
            action={
              past.length > 3 && (
                <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={more15}>
                  {more ? "접기" : "모두 보기"}
                </button>
              )
            }
          >
            {(more ? past : past.slice(0, 3)).map((m) => (
              <PastRow key={m.id} match={m} />
            ))}
          </Section>
        </>
      ) : (
        <div className="mt-6">
          <p className="text-[17px] font-semibold">매치에서 뛰면 여기부터 쌓여요</p>
          <p className={`mt-1 ${sub}`}>이긴 게임과 같이 뛴 사람들의 한마디가 남아요</p>
          {!profile?.upcoming.length && (
            <Link href="/" className={`mt-5 ${cta}`}>
              매치 보기
            </Link>
          )}
          <Link href={card ? "/me" : "/card/new"} className={`mt-2.5 ${ctaGray}`}>
            {card ? "내 농구 카드 보기" : "농구 카드 만들기"}
          </Link>
        </div>
      )}
    </>
  );
}

/** 많이 받은 순서. 한 번도 못 받은 것은 뺀다. */
function praiseList(past: PastMatch[]) {
  const s = sumUp(past);
  return [...SKILL_PRAISES.map((key, i) => ({ key, count: s.stats[i] })), ...s.hearts].filter((w) => w.count > 0).sort((a, b) => b.count - a.count);
}

const more15 = "-mr-2 h-11 px-2 text-[15px] font-medium text-[#6B7684]";

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <div className="flex min-h-11 items-center justify-between">
        <h2 className="text-[17px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function PastRow({ match: m }: { match: PastMatch }) {
  const words = Object.values(m.praises).reduce((a, n) => a + n, 0);
  return (
    <ListRow
      href={`/match/${m.id}/after`}
      title={shortDay(m.starts_at)}
      badge={m.mvp ? "가장 빛난 사람" : undefined}
      hot={m.mvp}
      name={m.place}
      strong={m.wins + m.losses ? `${m.wins}승 ${m.losses}패` : undefined}
      text={words ? `한마디 ${words}개` : undefined}
    />
  );
}

export function SeasonsPage() {
  const state = useMine();
  const old = state && state !== "failed" ? bySeason(state.profile?.past ?? []).filter((s) => s.from < seasonOf(state.now).from) : [];
  return (
    <StepPage back="/profile">
      {state === null ? (
        <Loading />
      ) : state === "failed" ? (
        <Failed />
      ) : old.length ? (
        <>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">지난 시즌</h1>
          {old.map((s) => {
            const sum = sumUp(s.past);
            return (
              <section key={s.name} className="mt-9">
                <p className="text-[15px] font-semibold text-[#B4531D]">{s.name}</p>
                <h2 className="text-[22px] leading-snug font-bold tracking-[-0.7px]">{timesText(sum.played)} 뛰었어요</h2>
                <p className={`mb-2 ${sub}`}>
                  {[sum.wins + sum.losses > 0 && `${sum.wins}승 ${sum.losses}패`, sum.praises > 0 && `한마디 ${sum.praises}개`].filter(Boolean).join(", ")}
                </p>
                {s.past.map((m) => (
                  <PastRow key={m.id} match={m} />
                ))}
              </section>
            );
          })}
        </>
      ) : (
        <Notice title="아직 지난 시즌이 없어요" text="계절이 바뀌면 여기에 쌓여요" />
      )}
    </StepPage>
  );
}

export function InfoPage() {
  const state = useMine();
  if (state === null || state === "failed") return <StepPage back="/profile">{state === null ? <Loading /> : <Failed />}</StepPage>;
  const { profile, card } = state;
  const name = profile?.name ?? card?.name;
  const level = profile?.level ?? card;
  return (
    <StepPage back="/profile">
      <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">내 정보</h1>
      {name || card ? (
        <dl className="mt-5">
          {name && <Row label="이름">{name}</Row>}
          {card && <Row label="포지션">{POSITION_LABEL[card.position]}</Row>}
          {level && <Row label="수준">{levelText(level)}</Row>}
          {card && <Row label="지역">{regionText(card)}</Row>}
        </dl>
      ) : (
        <p className={`mt-3 ${sub}`}>매치를 신청하거나 농구 카드를 만들면 채워져요</p>
      )}
      <ul className="mt-6">
        <Go href={card ? "/me" : "/card/new"}>{card ? "내 농구 카드" : "농구 카드 만들기"}</Go>
        <Go href="/map">우리 동네 농구인</Go>
        <Go href="/about">탭인 소개</Go>
        <Go href="/privacy">개인정보 처리방침</Go>
      </ul>
      <dl className="mt-6">
        <Row label="매치 2일 전까지 취소">전액 환불</Row>
        <Row label="그 뒤에 취소">어려울 수 있어요</Row>
      </dl>
      <p className={`mt-6 ${sub}`}>아직 로그인이 없어서 기록은 이 브라우저에서만 보여요</p>
    </StepPage>
  );
}

function Go({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex h-[52px] items-center justify-between text-[17px] font-semibold">
        {children}
        <Arrow />
      </Link>
    </li>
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
