"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AREA_GROUPS, AREA_KEYS, AREAS, COUPON, COUPON_RULE, inviteUrl, keepInvite, leaveEarly, loadEarly, saveEarly, TIMES, type AreaKey, type EarlyHome, type TimeKey } from "@/lib/early";
import { loadMyCard } from "@/lib/cards";
import { preloadKakao, shareToKakao } from "@/lib/kakaoShare";
import { errorText, MIN_AGE, phoneDigits, phoneText } from "@/lib/match";
import hands from "../../public/brand/hands.jpg";
import { KakaoButton } from "./KakaoButton";
import { Pick } from "./MatchAfter";
import { cta, field, Loading, StepPage, sub, useToast } from "./MatchUi";

const h1 = "mt-1 text-[26px] leading-[1.32] font-bold tracking-[-1px]";
const flip = <K,>(list: K[], key: K) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

export async function shareSeason(say: (text: string) => void, code?: string | null) {
  const result = await shareToKakao({
    message: "탭인 시즌 1, 같이 농구할래요?",
    description: "원하는 시간과 동네를 고르면 매치가 열릴 때 알려 줘요",
    url: inviteUrl(location.origin, code),
    imageUrl: `${location.origin}/brand/og.jpg`,
    button: "사전등록하기",
  });
  if (result === "copied") say("링크를 복사했어요. 친구에게 붙여 넣어 주세요.");
}

export function InviteButton({ code, say, children = "친구 부르기" }: { code?: string | null; say: (text: string) => void; children?: React.ReactNode }) {
  // 누른 뒤에 받으면 휴대폰이 카카오톡 창을 막는다.
  useEffect(preloadKakao, []);
  return <KakaoButton onClick={() => shareSeason(say, code)}>{children}</KakaoButton>;
}

/** 시즌 1 사전등록: 시간, 동네, 전화번호를 하나씩 묻는다. 이미 했으면 고치거나 그만둘 수 있다. */
export function EarlyForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [had, setHad] = useState(false);
  const [step, setStep] = useState(0);
  const [times, setTimes] = useState<TimeKey[]>([]);
  const [areas, setAreas] = useState<AreaKey[]>([]);
  const [phone, setPhone] = useState("");
  const [adult, setAdult] = useState(false);
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const [hasCard, setHasCard] = useState(true);
  const [home, setHome] = useState<EarlyHome | null>(null);
  const { toast, say } = useToast();

  useEffect(() => {
    keepInvite(location.search);
    loadEarly()
      .then(({ mine, opened }) => {
        setOpened(!!opened);
        setHad(!!mine);
        setTimes(mine?.times ?? []);
        setAreas(mine?.areas ?? []);
        setPhone(mine?.phone ?? "");
        setAdult(!!mine);
        setSms(!!mine);
      })
      .catch((e: unknown) => console.error("사전등록 불러오기 실패:", e))
      .finally(() => setReady(true));
    // 떠난 화면이 그대로 남아 있다가 다시 보일 수 있어서 처음으로 되돌린다.
    return () => {
      setReady(false);
      setStep(0);
      setBusy(false);
    };
  }, []);

  if (!ready) return <StepPage back="/"><Loading /></StepPage>;

  const go = (to: number) => {
    setStep(to);
    scrollTo(0, 0);
  };
  const save = async () => {
    setBusy(true);
    try {
      await saveEarly({ phone: phoneDigits(phone), times, areas });
      // 초대 코드는 등록해야 생긴다. 못 불러와도 등록은 끝났다.
      const [home, card] = await Promise.all([loadEarly().catch(() => null), loadMyCard().catch(() => null)]);
      setHome(home);
      setHasCard(!!card);
      go(3);
    } catch (e) {
      console.error("사전등록 실패:", e);
      say(errorText(e));
    }
    setBusy(false);
  };
  const leave = async () => {
    setBusy(true);
    try {
      await leaveEarly();
      router.replace("/");
    } catch (e) {
      console.error("사전등록 취소 실패:", e);
      say("취소하지 못했어요. 다시 시도해 주세요.");
      setBusy(false);
    }
  };

  if (step === 3)
    return (
      <main className="relative flex min-h-dvh flex-col justify-end bg-black text-white">
        <Image src={hands} alt="" fill preload placeholder="blur" sizes="100vw" className="object-cover object-[30%_50%]" />
        <span className="absolute inset-0 bg-linear-to-b from-black/10 from-30% to-black/85" />
        <div className="relative mx-auto w-full max-w-[560px] px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          <h1 className="text-[30px] leading-[1.28] font-bold tracking-[-1px]">
            등록했어요,
            <br />
            {!hasCard ? "이제 농구 카드를 만들어요" : opened ? "코트에서 만나요" : "시즌 1에서 만나요"}
          </h1>
          <p className="mt-2 text-[16px] font-semibold">매치가 열리면 {phoneText(phone)}로 알려 드려요</p>
          {!hasCard && (
            <>
              <p className="mt-6 text-[16px] font-semibold">사는 동네를 고르면 농구인 지도에 올라가요</p>
              <Link href="/card/new" className={`mt-4 ${cta}`}>
                농구 카드 만들기
              </Link>
            </>
          )}
          {home?.event && (
            <p className="mt-6 text-[16px] font-semibold">
              친구가 등록하면 {COUPON.amount} 쿠폰을 드려요
              <span className="mt-0.5 block text-[14px] font-medium text-white/80">{COUPON_RULE}</span>
            </p>
          )}
          <div className={`${home?.event ? "mt-4" : "mt-7"} grid gap-1.5`}>
            <InviteButton code={home?.code} say={say}>같이 뛸 친구 부르기</InviteButton>
            <button type="button" onClick={() => router.replace("/")} className="h-12 text-[16px] font-semibold">
              처음 화면으로
            </button>
          </div>
        </div>
        {toast}
      </main>
    );

  const ok = [times.length > 0, areas.length > 0, /^01\d{8,9}$/.test(phoneDigits(phone)) && adult && sms][step];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || busy) return;
        if (step < 2) go(step + 1);
        else save();
      }}
    >
      <StepPage
        back={step ? () => go(step - 1) : "/"}
        action={
          had && (
            <button type="button" disabled={busy} onClick={leave} className="-mr-2 h-11 px-2 text-[16px] font-semibold text-[#6B7684]">
              알림 그만 받기
            </button>
          )
        }
        foot={
          <button type="submit" disabled={!ok || busy} className={cta}>
            {busy ? "잠시만요…" : step < 2 ? "다음" : had ? "바꾸기" : opened ? "알림 받기" : "사전등록하기"}
          </button>
        }
      >
        <p className="text-[15px] font-semibold text-[#B4531D]">{opened ? "매치 알림" : "시즌 1 사전등록"} {step + 1} / 3</p>
        {step === 0 && (
          <>
            <h1 className={h1}>언제 뛰고 싶어요?</h1>
            <p className={`mt-1.5 mb-4 ${sub}`}>여러 개 골라도 돼요</p>
            <ul>
              {(Object.keys(TIMES) as TimeKey[]).map((k) => (
                <Pick key={k} on={times.includes(k)} onClick={() => setTimes(flip(times, k))}>
                  {TIMES[k]}
                </Pick>
              ))}
            </ul>
          </>
        )}
        {step === 1 && (
          <>
            <h1 className={h1}>어디까지 갈 수 있어요?</h1>
            <p className={`mt-1.5 mb-4 ${sub}`}>사는 곳이 아니라 뛰러 갈 수 있는 곳을 모두 골라 주세요. 서울부터 열고 많이 고른 곳으로 넓혀 갈게요.</p>
            {AREA_GROUPS.map((group) => (
              <section key={group} className="mt-6 first-of-type:mt-0">
                <h2 className="text-[15px] font-semibold text-[#6B7684]">{group}</h2>
                <ul>
                  {AREA_KEYS.filter((k) => AREAS[k].group === group).map((k) => (
                    <Pick key={k} on={areas.includes(k)} onClick={() => setAreas(flip(areas, k))}>
                      <span className="min-w-0 leading-snug">
                        {AREAS[k].name}
                        {AREAS[k].places && <span className={`mt-0.5 block ${sub}`}>{AREAS[k].places}</span>}
                      </span>
                    </Pick>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
        {step === 2 && (
          <>
            <h1 className={h1}>
              <label htmlFor="early-phone">어디로 알려 드릴까요?</label>
            </h1>
            <input id="early-phone" value={phoneText(phone)} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="010-0000-0000" className={`${field} mt-6!`} />
            <p className={`mt-2.5 ${sub}`}>매치 소식을 보낼 때만 써요</p>
            <div className="mt-7 grid gap-1">
              <Check on={adult} set={setAdult}>
                만 {MIN_AGE}세 이상이고,{" "}
                <Link href="/privacy" target="_blank" className="font-bold text-t1 underline underline-offset-2">
                  개인정보 수집
                </Link>
                에 동의해요
              </Check>
              <Check on={sms} set={setSms}>
                매치 소식을 광고 문자로 받는 데 동의해요
              </Check>
            </div>
          </>
        )}
      </StepPage>
      {toast}
    </form>
  );
}

function Check({ on, set, children }: { on: boolean; set: (on: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-[15px] font-medium text-t2">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-[22px] w-[22px] shrink-0 accent-brand" />
      <span>{children}</span>
    </label>
  );
}

