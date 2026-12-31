"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Card } from "@/lib/card";
import { alarmUrl, COUPON, COUPON_RULE, PHASE_TEXT, phaseOf, TIMES, timesText, whereText, type EarlyHome, type TimeKey } from "@/lib/early";
import gym from "../../public/brand/gym.jpg";
import { CouponLink } from "./Coupon";
import { InviteButton } from "./EarlyForm";
import { cta, inkPhoto, sub, useToast } from "./MatchUi";
import css from "./pickup.module.css";
import { Cloth, Rail } from "./Rail";

const KEYS = Object.keys(TIMES) as TimeKey[];
const CITIES = ["서울", "경기", "인천", "그 외"];

/** 첫 픽업을 올리기 전. 픽업이 걸릴 막대와 지역에서 뛰고 싶은 때와 곳을 고르고 알림을 켠다. */
export function BeforeFirst({ early, card, now }: { early: EarlyHome; card: Card | null; now: number }) {
  const { mine, count, event } = early;
  const [picked, setTimes] = useState<TimeKey[]>([]);
  const [city, setCity] = useState(CITIES[0]);
  const times = mine?.times ?? picked;
  const flip = (key: TimeKey) => setTimes(picked.includes(key) ? picked.filter((k) => k !== key) : KEYS.filter((k) => k === key || picked.includes(k)));

  return (
    <section aria-label="픽업 알림">
      <div className="flex items-start justify-between gap-4 pt-4">
        <h2 className="text-[25px] leading-[33px] font-extrabold tracking-[-1px]">{mine ? "픽업 알림을 켰어요" : "언제, 어디서 뛰고 싶으세요?"}</h2>
        {mine && (
          <Link href="/season" className="-my-1.5 -mr-2 flex h-11 shrink-0 items-center px-2 text-[16px] font-semibold text-[#6B7684]">
            바꾸기
          </Link>
        )}
      </div>
      <p className="mt-1 mb-4 text-[16px] font-medium text-t2">{PHASE_TEXT[phaseOf(now)]}</p>

      <Rail role={mine ? "img" : "group"} aria-label={mine ? timesText(times) : "뛰고 싶은 때"} className={css.six}>
        {KEYS.map((key, i) => {
          const [day, part] = TIMES[key].split(" ");
          const on = times.includes(key);
          const look = `${css.day} ${key.startsWith("sat") ? css.blue : key.startsWith("sun") ? css.red : ""} ${on ? css.on : ""}`;
          const cloth = (
            <Cloth length={on ? 100 : 78} order={i}>
              <small>{day}</small>
              <b>{part}</b>
            </Cloth>
          );
          return mine ? (
            <span key={key} className={look}>
              {cloth}
            </span>
          ) : (
            <button key={key} type="button" aria-pressed={on} aria-label={TIMES[key]} onClick={() => flip(key)} className={look}>
              {cloth}
            </button>
          );
        })}
      </Rail>

      {mine ? (
        <Waiting early={early} card={card} />
      ) : (
        <>
          <div className={css.bar}>
            <div role="group" aria-label="뛰고 싶은 지역" className={css.city}>
              {CITIES.map((c) => (
                <button key={c} type="button" aria-pressed={c === city} onClick={() => setCity(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="relative isolate -mx-5 h-[232px] overflow-hidden bg-t1 md:mx-0 md:h-[320px]">
            <Image src={gym} alt="" fill preload placeholder="blur" sizes="(min-width: 768px) 720px, 100vw" className={`object-[50%_70%] ${inkPhoto}`} />
          </div>
          <Link href={alarmUrl(city, times)} className={`mt-5 ${cta}`}>
            픽업 알림 받기
          </Link>
          <p className={`mt-3 text-center ${sub}`}>{event ? `알림을 켜고 친구를 부르면 ${COUPON.amount} 쿠폰도 드려요` : "픽업이 열리면 문자로 알려 드려요"}</p>
        </>
      )}
      {count && <p className={`mt-3 ${mine ? "" : "text-center"} ${sub}`}>지금 {count}명이 기다리고 있어요</p>}
    </section>
  );
}

/** 알림을 켠 뒤: 고른 동네, 농구 카드, 친구 부르기 */
function Waiting({ early: { mine, event, code, friends = 0, coupons = 0 }, card }: { early: EarlyHome; card: Card | null }) {
  const { toast, say } = useToast();
  return (
    <>
      <p className="mt-3 text-[16px] font-semibold">{whereText(mine!)}</p>
      <p className={sub}>픽업이 열리면 문자로 알려 드려요</p>
      {card ? (
        <Link href="/map" className="mt-3 flex min-h-11 items-center justify-between gap-4">
          <span className={sub}>{card.sigungu} 농구인으로 지도에 올라가 있어요</span>
          <span className="shrink-0 text-[16px] font-bold text-[#B4531D]">지도 보기</span>
        </Link>
      ) : (
        <>
          <p className="mt-7 text-[17px] font-bold">
            이제 농구 카드를 만들어요
            <span className={`mt-0.5 block ${sub}`}>사는 동네를 고르면 농구인 지도에 한 명으로 올라가요</span>
          </p>
          <Link href="/card/new" className={`mt-4 ${cta}`}>
            농구 카드 만들기
          </Link>
        </>
      )}
      {event && (
        <p className="mt-7 text-[17px] font-bold">
          {friends < COUPON.max ? `친구가 등록하면 ${COUPON.amount} 쿠폰을 드려요` : `쿠폰 ${COUPON.max}장을 모두 받았어요`}
          <span className={`mt-0.5 block ${sub}`}>{COUPON_RULE}</span>
        </p>
      )}
      {coupons > 0 && (
        <div className="mt-4">
          <CouponLink count={coupons} />
        </div>
      )}
      <div className="mt-4">
        <InviteButton code={code} say={say} />
      </div>
      {toast}
    </>
  );
}
