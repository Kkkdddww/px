"use client";

// 탭인 플로우. 화면 기준: docs/tapin-screens.md 4장, 확인 규칙: docs/tapin-checkin-trust.md
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadCourts, type CourtWithLive } from "@/lib/courts";
import { distanceM, getPosition, type GeoError, type Position } from "@/lib/geo";
import { lightsOffHour, seoulHour } from "@/lib/plans";
import {
  asksFreeHoop,
  BUCKET_VALUE,
  gameState,
  HEADCOUNT_BUCKETS,
  STATE_SUMMARY,
  type GameState,
  type HeadcountBucket,
} from "@/lib/status";
import { preloadKakao, shareOther, shareToKakao, shareUrls } from "@/lib/kakaoShare";
import { shareMessage } from "@/lib/share";
import { submitTapin, type TapinCondition } from "@/lib/tapin";
import { KakaoButton } from "./KakaoButton";

/** 서버 판정과 같은 반경. 화면 안내용이고 실제 판정은 서버 tapin()이 한다. */
const RADIUS_M = 150;

type Near = { court: CourtWithLive; d: number };

type Step =
  | { k: "loading" }
  | { k: "locating" }
  | { k: "geo_error"; reason: GeoError }
  | { k: "pick"; near: Near[]; others: Near[] }
  | { k: "too_far"; court: CourtWithLive; d: number }
  | { k: "count"; court: CourtWithLive }
  | { k: "hoop"; court: CourtWithLive; headcount: HeadcountBucket }
  | { k: "cond"; court: CourtWithLive; headcount: HeadcountBucket; freeHoop: boolean | null }
  | { k: "sending" }
  | {
      k: "done";
      court: CourtWithLive;
      headcount: HeadcountBucket;
      freeHoop: boolean | null;
      weak: boolean;
      saved: boolean;
    }
  | { k: "error"; text: string; retry?: () => void };

const COUNT_LABEL: Record<HeadcountBucket, string> = {
  solo: "나 혼자",
  "2-3": "2~3명",
  "4-5": "4~5명",
  "6-10": "6~10명",
  "10+": "10명 넘게",
};
const COUNT_HINT: Record<HeadcountBucket, string> = {
  solo: "슛 연습",
  "2-3": "2:2 하거나 슛",
  "4-5": "1명 더 오면 3:3",
  "6-10": "게임 중",
  "10+": "사람 많아요",
};
const CONDITIONS: { key: TapinCondition; label: string }[] = [
  { key: "wet", label: "바닥 젖음" },
  { key: "lights_out", label: "조명 꺼짐" },
  { key: "event", label: "대관·행사 중" },
  { key: "no_net", label: "그물 없음" },
];
const DONE_TEXT: Partial<Record<GameState, string>> = {
  one_more: "1명만 오면 3:3",
  shoot: "슛 연습하기 좋아요",
};

export function distanceText(d: number): string {
  return d < 1000 ? `${Math.round(d / 10) * 10}m` : `${(d / 1000).toFixed(1)}km`;
}

export function TapinFlow({ slug, qrKey }: { slug?: string | null; qrKey?: string | null }) {
  const [step, setStep] = useState<Step>({ k: "loading" });
  const courts = useRef<CourtWithLive[]>([]);
  const pos = useRef<Position | null>(null);
  const key = useRef<string | null>(qrKey ?? null);

  /** 위치를 받고, 정해진 코트가 있으면 거리 확인 → 인원 / 없으면 근처 코트 고르기. */
  const locate = useCallback(async (court: CourtWithLive | null) => {
    setStep({ k: "locating" });
    let p: Position;
    try {
      p = await getPosition();
    } catch (e) {
      setStep({ k: "geo_error", reason: e as GeoError });
      return;
    }
    pos.current = p;
    const slack = Math.min(p.accuracy, 300);
    if (court) {
      const d = distanceM(p, court);
      setStep(d - slack > RADIUS_M ? { k: "too_far", court, d } : { k: "count", court });
      return;
    }
    const all = courts.current.map((c) => ({ court: c, d: distanceM(p, c) })).sort((a, b) => a.d - b.d);
    const near = all.filter((n) => n.d - slack <= RADIUS_M);
    setStep({ k: "pick", near, others: all.filter((n) => !near.includes(n)).slice(0, 3) });
  }, []);

  useEffect(() => {
    loadCourts()
      .then(({ courts: list }) => {
        courts.current = list;
        const court = slug ? (list.find((c) => c.slug === slug) ?? null) : null;
        if (slug && !court) return setStep({ k: "error", text: "코트를 찾지 못했어요." });
        // QR로 들어왔으면 위치 없이 바로 인원 (키가 틀리면 서버가 위치를 요구한다).
        if (court && key.current) return setStep({ k: "count", court });
        return locate(court);
      })
      .catch((e: unknown) => {
        console.error(e);
        setStep({ k: "error", text: "코트 정보를 불러오지 못했어요.", retry: () => location.reload() });
      });
  }, [slug, locate]);

  const submit = async (court: CourtWithLive, headcount: HeadcountBucket, freeHoop: boolean | null, conditions: TapinCondition[]) => {
    setStep({ k: "sending" });
    const r = await submitTapin({ courtId: court.id, headcount, conditions, position: pos.current, qrKey: key.current, freeHoop });
    const retry = () => submit(court, headcount, freeHoop, conditions);
    if (r.ok) return setStep({ k: "done", court, headcount, freeHoop, weak: r.weight < 0.5, saved: true });
    switch (r.reason) {
      case "not_configured": // 샘플 모드
        return setStep({ k: "done", court, headcount, freeHoop, weak: false, saved: false });
      case "too_far":
        return setStep({ k: "too_far", court, d: r.distanceM });
      case "location_required":
        key.current = null; // QR 키가 바뀌었거나 틀림 → 위치로
        return setStep({
          k: "error",
          text: "QR이 맞지 않아요. 위치로 확인할게요.",
          retry: () => locate(court),
        });
      case "rate_limited":
        return setStep({ k: "error", text: "탭인은 1시간에 5곳까지 할 수 있어요.\n잠시 후 다시 해주세요." });
      case "auth_disabled":
        return setStep({ k: "error", text: "지금은 탭인할 수 없어요.\n(익명 로그인이 꺼져 있어요)" });
      case "court_not_found":
        return setStep({ k: "error", text: "코트를 찾지 못했어요." });
      default:
        return setStep({ k: "error", text: "탭인하지 못했어요. 다시 시도해 주세요.", retry });
    }
  };

  const backToPick = () => (pos.current ? locate(null) : setStep({ k: "error", text: "위치를 다시 확인할게요.", retry: () => locate(null) }));

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-white">
      <nav className="flex h-[52px] items-center justify-between px-[18px] pt-[env(safe-area-inset-top)]">
        <Link href="/courts" aria-label="지도로" className="-ml-1 p-1">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="#191F28" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </Link>
        {step.k === "cond" && (
          <button
            type="button"
            onClick={() => submit(step.court, step.headcount, step.freeHoop, [])}
            className="text-[15px] font-semibold text-t3"
          >
            건너뛰기
          </button>
        )}
      </nav>
      <div className="flex flex-1 flex-col px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <Body step={step} setStep={setStep} locate={locate} submit={submit} backToPick={backToPick} />
      </div>
    </main>
  );
}

function Body({
  step,
  setStep,
  locate,
  submit,
  backToPick,
}: {
  step: Step;
  setStep: (s: Step) => void;
  locate: (c: CourtWithLive | null) => void;
  submit: (c: CourtWithLive, h: HeadcountBucket, f: boolean | null, cond: TapinCondition[]) => void;
  backToPick: () => void;
}) {
  switch (step.k) {
    case "loading":
    case "sending":
      return <Center text={step.k === "sending" ? "올리는 중…" : "불러오는 중…"} />;

    case "locating":
      return (
        <>
          <Title>지금 어디 코트예요?</Title>
          <Sub>코트 근처인지만 확인하고 위치는 저장하지 않아요</Sub>
          <Center text="위치 확인 중…" />
        </>
      );

    case "geo_error":
      return (
        <>
          <Title>{step.reason === "denied" ? "위치를 켜야 탭인할 수 있어요" : "위치를 확인하지 못했어요"}</Title>
          <Sub>
            {step.reason === "denied"
              ? "코트에 도착하면 위치를 켜고 탭인해 주세요. 코트 근처인지만 확인하고 위치는 저장하지 않아요."
              : "잠시 후 다시 시도해 주세요. 실내나 건물 사이에서는 위치가 잘 안 잡힐 수 있어요."}
          </Sub>
          {step.reason === "denied" && (
            <div className="mt-6 rounded-2xl bg-fill p-4 text-sm leading-relaxed font-medium text-t2">
              <b className="text-t1">아이폰</b> 설정 → 개인정보 보호 및 보안 → 위치 서비스 → Safari 웹 사이트 → &lsquo;앱을 사용하는 동안&rsquo;
              <br />
              <b className="text-t1">안드로이드</b> 주소창 왼쪽 자물쇠 → 권한 → 위치 허용
            </div>
          )}
          <Bottom>
            <Primary onClick={() => locate(null)}>다시 시도</Primary>
            <Secondary href="/courts">지도에서 갈게요 누르기</Secondary>
          </Bottom>
        </>
      );

    case "pick":
      return step.near.length > 0 ? (
        <>
          <Title>지금 어디 코트예요?</Title>
          <div className="mt-8 flex flex-col gap-2.5">
            {step.near.map(({ court, d }, i) => (
              <button
                key={court.id}
                type="button"
                onClick={() => setStep({ k: "count", court })}
                className={`flex items-center justify-between rounded-[20px] px-5 py-5 text-left ${
                  i === 0 ? "bg-brand-tint shadow-[inset_0_0_0_2px_var(--color-brand)]" : "bg-fill"
                }`}
              >
                <span>
                  <span className="block text-[19px] font-bold">{court.name}</span>
                  <span className="mt-1 block text-sm font-semibold text-t3">여기서 {distanceText(d)}</span>
                </span>
                <span className={`text-[15px] font-bold ${i === 0 ? "text-brand-deep" : "text-t2"}`}>여기서 탭인</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <Title>근처에 코트가 없어요</Title>
          <Sub>코트 {RADIUS_M}m 안에서 탭인할 수 있어요. 가는 중이라면 갈게요를 눌러 주세요.</Sub>
          <div className="mt-8 flex flex-col gap-2">
            {step.others.map(({ court, d }) => (
              <Link
                key={court.id}
                href={`/c/${court.slug}`}
                className="flex items-center justify-between rounded-[18px] bg-fill px-5 py-4"
              >
                <span>
                  <span className="block text-[17px] font-bold">{court.name}</span>
                  <span className="mt-0.5 block text-sm font-semibold text-t3">{distanceText(d)}</span>
                </span>
                <span className="text-[15px] font-bold text-brand-deep">갈게요</span>
              </Link>
            ))}
          </div>
          <Bottom>
            <Primary onClick={() => locate(null)}>위치 다시 확인</Primary>
          </Bottom>
        </>
      );

    case "too_far":
      return (
        <>
          <Title>코트에서 조금 멀어요 ({distanceText(step.d)})</Title>
          <Sub>{step.court.name} {RADIUS_M}m 안에서 탭인할 수 있어요. 가는 중이라면 갈게요로 알려 주세요.</Sub>
          <Bottom>
            <Primary href={`/c/${step.court.slug}`}>갈게요로 바꾸기</Primary>
            <Secondary onClick={() => locate(step.court)}>위치 다시 확인</Secondary>
          </Bottom>
        </>
      );

    case "count": {
      const off = lightsOffHour(step.court.lights_off);
      const pastLightsOff = off !== null && seoulHour(new Date()) >= off;
      return (
        <>
          <Caption>{step.court.name}</Caption>
          {pastLightsOff && (
            <span className="mt-3 self-start rounded-lg bg-fill px-2.5 py-1 text-xs font-bold text-t2">소등 시간이 지났어요</span>
          )}
          <Title>지금 코트에 몇 명?</Title>
          <Sub>나 포함, 대충 세도 돼요</Sub>
          <Options>
            {HEADCOUNT_BUCKETS.map((b) => (
              <Option
                key={b}
                label={COUNT_LABEL[b]}
                hint={COUNT_HINT[b]}
                onClick={() =>
                  setStep(
                    asksFreeHoop(step.court.hoops, b)
                      ? { k: "hoop", court: step.court, headcount: b }
                      : { k: "cond", court: step.court, headcount: b, freeHoop: null },
                  )
                }
              />
            ))}
          </Options>
          <button type="button" onClick={backToPick} className="mt-6 text-sm font-semibold text-t3 underline underline-offset-[3px]">
            이 코트가 아니에요
          </button>
        </>
      );
    }

    case "hoop":
      return (
        <>
          <Caption>{step.court.name}</Caption>
          <Title>빈 골대 있어요?</Title>
          <Sub>골대 {step.court.hoops}개 중에서요</Sub>
          <Options>
            <Option label="있어요" hint="슛하러 와도 돼요" onClick={() => setStep({ ...step, k: "cond", freeHoop: true })} />
            <Option label="다 쓰고 있어요" hint="기다려야 해요" onClick={() => setStep({ ...step, k: "cond", freeHoop: false })} />
          </Options>
          <button
            type="button"
            onClick={() => setStep({ ...step, k: "cond", freeHoop: null })}
            className="mt-6 text-sm font-semibold text-t3 underline underline-offset-[3px]"
          >
            잘 모르겠어요
          </button>
        </>
      );

    case "cond":
      return <ConditionStep court={step.court} onDone={(c) => submit(step.court, step.headcount, step.freeHoop, c)} />;

    case "done":
      return <Done {...step} />;

    case "error":
      return (
        <>
          <Title>{step.text.split("\n")[0]}</Title>
          {step.text.includes("\n") && <Sub>{step.text.split("\n").slice(1).join(" ")}</Sub>}
          <Bottom>
            {step.retry && <Primary onClick={step.retry}>다시 시도</Primary>}
            <Secondary href="/courts">지도로 돌아가기</Secondary>
          </Bottom>
        </>
      );
  }
}

function ConditionStep({ court, onDone }: { court: CourtWithLive; onDone: (c: TapinCondition[]) => void }) {
  const [picked, setPicked] = useState<Set<TapinCondition>>(new Set());
  const toggle = (k: TapinCondition) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const chip = (active: boolean) =>
    `h-12 rounded-[14px] px-4 text-[15px] font-bold ${active ? "bg-brand-tint text-brand-deep shadow-[inset_0_0_0_2px_var(--color-brand)]" : "bg-fill text-t1"}`;
  return (
    <>
      <Caption>{court.name}</Caption>
      <Title>코트 상태는요?</Title>
      <Sub>문제가 있을 때만 골라 주세요</Sub>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={() => setPicked(new Set())} className={chip(picked.size === 0)}>
          괜찮음
        </button>
        {CONDITIONS.map(({ key, label }) => (
          <button key={key} type="button" onClick={() => toggle(key)} className={chip(picked.has(key))}>
            {label}
          </button>
        ))}
      </div>
      <Bottom>
        <Primary onClick={() => onDone([...picked])}>완료</Primary>
      </Bottom>
    </>
  );
}

function Done({
  court,
  headcount,
  freeHoop,
  weak,
  saved,
}: {
  court: CourtWithLive;
  headcount: HeadcountBucket;
  freeHoop: boolean | null;
  weak: boolean;
  saved: boolean;
}) {
  const state = gameState(BUCKET_VALUE[headcount], court.hoops, freeHoop);
  const big = DONE_TEXT[state] ?? STATE_SUMMARY[state];
  const people = headcount === "solo" ? "혼자 있어요" : `약 ${COUNT_LABEL[headcount]}`;
  const message = shareMessage(court.name, headcount, state, freeHoop);
  const [copied, setCopied] = useState(false);
  useEffect(preloadKakao, []);

  const description = `${court.name} · 탭인에서 지금 상황 보기`;
  const kakao = async () => {
    if ((await shareToKakao({ message, description, ...shareUrls(court.slug) })) === "copied") setCopied(true);
  };
  const other = async () => {
    if ((await shareOther({ message, url: shareUrls(court.slug).url })) === "copied") setCopied(true);
  };

  return (
    <>
      <div className="flex flex-col items-center pt-9 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-tint">
          <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#F08A4B" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="mt-4 text-[15px] font-bold text-brand-deep">탭인 완료</p>
        <p className="mt-2 text-[32px] leading-[1.28] font-extrabold tracking-[-1px]">{big}</p>
        <p className="mt-2.5 text-[15px] font-medium text-t2">
          {court.name} · {people}
          {freeHoop ? " · 빈 골대 있음" : ""}
        </p>
        {weak && (
          <p className="mt-3 rounded-lg bg-fill px-3 py-1.5 text-xs font-semibold text-t2">
            위치가 정확하지 않아 &lsquo;확인 중&rsquo;으로 표시돼요
          </p>
        )}
        {!saved && (
          <p className="mt-3 rounded-lg bg-fill px-3 py-1.5 text-xs font-semibold text-t2">샘플 모드라 저장되지 않았어요</p>
        )}
      </div>

      <div className="mt-8 rounded-[18px] bg-fill px-[18px] py-4 text-[15px] leading-normal font-medium">
        <small className="mb-1.5 block text-xs font-semibold text-t3">친구에게 보낼 메시지</small>
        {message}
      </div>
      {copied && <p className="mt-3 text-center text-sm font-semibold text-t3">메시지와 링크를 복사했어요</p>}
      <Bottom>
        <KakaoButton onClick={kakao} />
        <div className="flex">
          <Secondary onClick={other}>다른 앱으로 공유</Secondary>
          <Secondary href="/courts">지도로 돌아가기</Secondary>
        </div>
      </Bottom>
    </>
  );
}

/* ---------------- 작은 조각들 ---------------- */

function Title({ children }: { children: React.ReactNode }) {
  return <h1 className="mt-2 text-[28px] leading-[1.32] font-extrabold tracking-[-0.8px] whitespace-pre-line">{children}</h1>;
}
function Sub({ children }: { children: React.ReactNode }) {
  return <p className="mt-2.5 text-[15px] leading-relaxed font-medium text-t2">{children}</p>;
}
function Caption({ children }: { children: React.ReactNode }) {
  return <p className="mt-[18px] text-sm font-semibold text-t3">{children}</p>;
}
function Center({ text }: { text: string }) {
  return <p className="my-auto py-20 text-center text-[15px] font-semibold text-t3">{text}</p>;
}
function Options({ children }: { children: React.ReactNode }) {
  return <div className="mt-8 flex flex-col gap-2.5">{children}</div>;
}
function Option({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[68px] items-center justify-between rounded-[18px] bg-fill px-[22px] text-left active:bg-brand-tint active:shadow-[inset_0_0_0_2px_var(--color-brand)]"
    >
      <span className="text-[19px] font-bold">{label}</span>
      <span className="text-sm font-semibold text-t3">{hint}</span>
    </button>
  );
}
function Bottom({ children }: { children: React.ReactNode }) {
  return <div className="mt-auto flex flex-col gap-2 pt-8">{children}</div>;
}
const primaryCls =
  "flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press";
const secondaryCls = "flex h-14 w-full items-center justify-center rounded-2xl text-[16px] font-bold text-t2";
function Primary({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  return href ? (
    <Link href={href} className={primaryCls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={primaryCls}>
      {children}
    </button>
  );
}
function Secondary({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  return href ? (
    <Link href={href} className={secondaryCls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={secondaryCls}>
      {children}
    </button>
  );
}
