"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { liveStatus, loadCourts, type CourtWithLive } from "@/lib/courts";
import { feeText, loadMatches, MATCH_LEVELS, placeText, splitHome, whenText, type Match, type MatchLevel } from "@/lib/match";
import { BUCKET_LABEL, sortPriority, STATE_SUMMARY } from "@/lib/status";
import play from "../../public/brand/play.jpg";
import smile from "../../public/brand/smile.jpg";
import { ctaGray, Failed, Loading, TabPage, VenuePhoto } from "./MatchUi";

type Item = Match & { joined: boolean };

/** 첫 화면: 가장 가까운 한 자리, 그 아래 나머지 매치. 매치가 적으면 야외 코트를 이어서 보여 준다. */
export function MatchList() {
  const [state, setState] = useState<{ list: Item[]; now: number } | "failed" | null>(null);

  useEffect(() => {
    loadMatches()
      .then((list) => setState({ list, now: Date.now() }))
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setState("failed");
      });
  }, []);

  return (
    <TabPage active="match" title="농구 매치" action={<span className="text-[16px] font-semibold">서울</span>}>
      {state === null ? <Loading /> : state === "failed" ? <Failed /> : <Body {...state} />}
      {state !== null && (
        <footer className="mt-12 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-medium text-[#6B7684]">
          <Link href="/about">탭인 소개</Link>
          <Link href="/card/new">농구 카드 만들기</Link>
          <Link href="/privacy">개인정보 처리방침</Link>
        </footer>
      )}
    </TabPage>
  );
}

function Body({ list, now }: { list: Item[]; now: number }) {
  const [level, setLevel] = useState<MatchLevel | null>(null);
  const { top, rest } = splitHome(list);
  const levels = (Object.keys(MATCH_LEVELS) as MatchLevel[]).filter((l) => l !== "any" && list.some((m) => m.level === l));
  // 수준을 고르면 누구나 오는 매치도 같이, 위에 크게 나온 매치도 빼지 않고 보여 준다.
  const rows = level ? list.filter((m) => m.level === level || m.level === "any") : rest;

  return (
    <>
      {top ? (
        <Hero
          image={play}
          href={`/match/${top.id}`}
          eyebrow={top.joined ? "내 다음 매치" : "가장 가까운 한 자리"}
          title={top.joined ? `${whenText(top.starts_at, now)}에 만나요` : `${whenText(top.starts_at, now)}, ${top.left}자리 남았어요`}
          text={top.joined ? placeText(top) : `${placeText(top)}, ${feeText(top.fee)}`}
        />
      ) : (
        <Hero
          image={smile}
          title={
            <>
              한 자리로 시작해,
              <br />한 시즌이 돼요
            </>
          }
          text={list.length ? "지금 열린 매치는 자리가 다 찼어요" : "첫 매치를 준비하고 있어요"}
        />
      )}

      {rows.length > 0 && (
        <section className="mt-6">
          {levels.length && list.some((m) => m.level !== levels[0]) ? (
            <div role="group" aria-label="수준" className="-mx-2 flex overflow-x-auto [scrollbar-width:none]">
              {[null, ...levels].map((l) => (
                <button
                  key={l ?? "all"}
                  type="button"
                  aria-pressed={level === l}
                  onClick={() => setLevel(l)}
                  className={`h-11 shrink-0 px-2 text-[17px] ${level === l ? "font-bold" : "font-semibold text-[#6B7684]"}`}
                >
                  {l ? MATCH_LEVELS[l] : "모두"}
                </button>
              ))}
            </div>
          ) : (
            <h2 className="flex h-11 items-center text-[17px] font-bold">다른 매치</h2>
          )}
          {rows.map((m) => (
            <MatchRow key={m.id} match={m} now={now} />
          ))}
        </section>
      )}

      {rest.length < 3 && !level && <Courts now={now} />}
    </>
  );
}

function Hero({ image, href, eyebrow, title, text }: { image: StaticImageData; href?: string; eyebrow?: string; title: React.ReactNode; text: string }) {
  const body = (
    <>
      <Image src={image} alt="" fill preload placeholder="blur" sizes="(min-width: 760px) 720px, 100vw" className="object-cover object-[50%_30%]" />
      <span className="absolute inset-0 bg-linear-to-b from-transparent from-35% to-black/80" />
      <span className="absolute inset-x-[18px] bottom-4 text-white">
        {eyebrow && <span className="block text-[14px] font-semibold">{eyebrow}</span>}
        <span className="block text-[22px] leading-snug font-bold tracking-[-0.7px] md:text-[28px]">{title}</span>
        <span className="mt-0.5 block text-[15px] font-semibold">{text}</span>
      </span>
    </>
  );
  const box = "relative mt-3 block h-[250px] overflow-hidden rounded-[14px] md:h-[340px]";
  return href ? (
    <Link href={href} className={box}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

/** 목록 한 줄: 글자는 왼쪽, 사진은 오른쪽 */
function ListRow({ href, title, badge, hot, name, strong, text, photo, dim }: { href: string; title: string; badge?: string; hot?: boolean; name: string; strong: string; text?: string; photo?: string | null; dim?: boolean }) {
  return (
    <Link href={href} className={`flex items-center gap-3.5 py-2.5 ${dim ? "opacity-50" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className={`flex flex-wrap items-baseline gap-x-2 text-[18px] leading-snug font-bold tracking-[-0.4px] ${hot ? "text-[#B4531D]" : ""}`}>
          {title}
          {badge && <span className="text-[15px] font-semibold tracking-normal">{badge}</span>}
        </span>
        <span className="block text-[17px] leading-snug font-semibold">{name}</span>
        <span className="mt-0.5 flex flex-wrap gap-x-2 text-[15px] font-medium text-[#6B7684]">
          <span className="font-semibold text-t2">{strong}</span>
          {text}
        </span>
      </span>
      <VenuePhoto url={photo} className="h-[78px] w-[78px] rounded-[10px]" />
    </Link>
  );
}

function MatchRow({ match: m, now }: { match: Item; now: number }) {
  const full = m.left === 0 && !m.joined;
  const few = !m.joined && !full && m.left <= 3;
  return (
    <ListRow
      href={`/match/${m.id}`}
      title={whenText(m.starts_at, now)}
      badge={m.joined ? "신청했어요" : full ? "마감" : few ? `${m.left}자리 남음` : undefined}
      hot={few || m.joined}
      name={placeText(m)}
      strong="5대5"
      text={`${MATCH_LEVELS[m.level]}, ${feeText(m.fee)}`}
      photo={m.venue?.photo_url}
      dim={full}
    />
  );
}

function Courts({ now }: { now: number }) {
  const [data, setData] = useState<{ courts: CourtWithLive[]; sample: boolean } | null>(null);
  useEffect(() => {
    // 코트를 못 불러와도 매치 화면은 그대로 쓸 수 있다.
    loadCourts()
      .then((r) => setData({ courts: r.courts, sample: r.source === "sample" }))
      .catch((e: unknown) => console.error("코트 불러오기 실패:", e));
  }, []);
  if (!data?.courts.length) return null;

  const all = data.courts.map((court) => ({ court, status: liveStatus(court, new Date(now)) }));
  const busy = all.filter((c) => c.status.freshness === "fresh" && c.status.state !== "empty").sort((a, b) => sortPriority(a.status) - sortPriority(b.status));
  const shown = (busy.length ? busy : all).slice(0, 3);

  return (
    <section className="mt-6">
      <h2 className="flex h-11 items-center text-[17px] font-bold">{busy.length ? "지금 사람 있는 코트" : "매치가 없는 날엔 야외 코트"}</h2>
      {data.sample && <p className="text-[14px] font-medium text-[#6B7684]">예시 코트예요. 실제 인원이 아니에요.</p>}
      {shown.map(({ court: c, status }) => {
        const count = busy.length > 0 && c.live?.headcount ? (c.live.headcount === "solo" ? "1명" : BUCKET_LABEL[c.live.headcount]) : null;
        return (
          <ListRow
            key={c.id}
            href={`/c/${c.slug}`}
            title={count ?? c.name}
            badge={count ? STATE_SUMMARY[status.state] : undefined}
            hot={status.state === "one_more" && !!count}
            name={count ? c.name : (c.address ?? "야외 코트")}
            strong={`골대 ${c.hoops}개`}
            text={c.lights ? "조명 있음" : undefined}
          />
        );
      })}
      <Link href="/courts" className={`mt-3 ${ctaGray}`}>
        코트 지도 보기
      </Link>
    </section>
  );
}
