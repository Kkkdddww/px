"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadMyCard } from "@/lib/cards";
import { AREA_GROUPS, AREA_KEYS, areaOf, AREAS, COUPON, COUPON_RULE, inviteUrl, keepInvite, leaveEarly, loadEarly, playerUrl, saveEarly, nearText, testOpen, TIMES, type AreaKey, type EarlyHome, type TimeKey } from "@/lib/early";
import { preloadKakao, shareToKakao } from "@/lib/kakaoShare";
import { regionText } from "@/lib/card";
import { errorText, MIN_AGE, phoneDigits, phoneText } from "@/lib/match";
import hands from "../../public/brand/hands.jpg";
import { KakaoButton } from "./KakaoButton";
import { Pick } from "./MatchAfter";
import { RegionPicker } from "./RegionPicker";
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

/** 시즌 1 사전등록: 동네, 시간, 전화번호를 하나씩 묻는다. 끝나면 고른 동네로 선수 등록을 이어서 한다. */
export function EarlyForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [had, setHad] = useState(false);
  const [step, setStep] = useState(0);
  const [region, setRegion] = useState<{ sido: string; sigungu: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const [times, setTimes] = useState<TimeKey[]>([]);
  const [areas, setAreas] = useState<AreaKey[]>([]);
  const [phone, setPhone] = useState("");
  const [test, setTest] = useState(false);
  const [askTest, setAskTest] = useState(false);
  const [adult, setAdult] = useState(false);
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [home, setHome] = useState<EarlyHome | null>(null);
  const { toast, say } = useToast();

  useEffect(() => {
    keepInvite(location.search);
    // 선수 등록을 먼저 한 사람은 카드에 적은 동네로 채운다.
    const myCard = loadMyCard().catch((e: unknown) => {
      console.error("내 카드 불러오기 실패:", e);
      return null;
    });
    Promise.all([loadEarly(), myCard])
      .then(([{ mine }, card]) => {
        const from = mine ?? card;
        const home = from?.sido && from.sigungu ? { sido: from.sido, sigungu: from.sigungu } : null;
        setHad(!!mine);
        setRegion(home);
        setTest(mine?.test ?? false);
        setTimes(mine?.times ?? []);
        setAreas(mine?.areas ?? (home ? [areaOf(home.sido, home.sigungu)] : []));
        setPhone(mine?.phone ?? "");
        setAdult(!!mine);
        setSms(!!mine);
      })
      .catch((e: unknown) => console.error("사전등록 불러오기 실패:", e))
      .finally(() => {
        setAskTest(testOpen(Date.now()));
        setReady(true);
      });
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
  // 고른 동네의 권역은 저절로 고른다. 동네를 바꾸면 먼저 고른 동네의 권역은 뺀다.
  const pickRegion = (sido: string, sigungu: string) => {
    const old = region && areaOf(region.sido, region.sigungu);
    setAreas([...new Set([...areas.filter((k) => k !== old), areaOf(sido, sigungu)])]);
    setRegion({ sido, sigungu });
    setPicking(false);
  };
  const save = async () => {
    if (!region) return;
    setBusy(true);
    try {
      await saveEarly({ phone: phoneDigits(phone), times, areas, ...region, test });
      // 초대 코드는 등록해야 생긴다. 못 불러와도 등록은 끝났다.
      setHome(await loadEarly().catch(() => null));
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

  if (step === 3 && region) return <Done home={home} region={region} phone={phone} say={say} toast={toast} />;

  const ok = [!!region && areas.length > 0, times.length > 0, /^01\d{8,9}$/.test(phoneDigits(phone)) && adult && sms][step];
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
            {busy ? "잠시만요…" : step < 2 ? "다음" : had ? "바꾸기" : "사전등록하기"}
          </button>
        }
      >
        <p className="text-[15px] font-semibold text-[#B4531D]">시즌 1 사전등록 {step + 1} / 3</p>
        {step === 0 && (
          <>
            <h1 className={h1}>주로 어디서 뛰어요?</h1>
            <p className={`mt-1.5 ${sub}`}>사람이 많이 모인 동네부터 체육관을 구해요</p>
            <button type="button" onClick={() => setPicking(true)} className="mt-5 flex h-14 w-full items-center justify-between rounded-2xl bg-fill px-4">
              <span className={region ? "text-[17px] font-bold" : "text-[17px] font-medium text-[#6B7684]"}>{region ? regionText(region) : "동네 고르기"}</span>
              <span className="text-[15px] font-bold text-[#6B7684]">{region ? "바꾸기" : "열기"}</span>
            </button>
            {region && (
              <>
                <h2 className="mt-9 text-[19px] font-bold tracking-[-0.4px]">어디까지 갈 수 있어요?</h2>
                <p className={`mt-1 mb-5 ${sub}`}>여러 개 고르면 매치가 더 빨리 잡혀요</p>
                {AREA_GROUPS.map((group) => (
                  <section key={group} className="mt-6 first-of-type:mt-0">
                    <h3 className="text-[15px] font-semibold text-[#6B7684]">{group}</h3>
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
          </>
        )}
        {step === 1 && (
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
        {step === 2 && (
          <>
            <h1 className={h1}>
              <label htmlFor="early-phone">어디로 알려 드릴까요?</label>
            </h1>
            <input id="early-phone" value={phoneText(phone)} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="010-0000-0000" className={`${field} mt-6!`} />
            <p className={`mt-2.5 ${sub}`}>매치 소식을 보낼 때만 써요</p>
            <div className="mt-7 grid gap-1">
              {askTest && (
                <Check on={test} set={setTest}>
                  2월 초에 테스트 경기를 열면 먼저 불러 주세요 (선택)
                </Check>
              )}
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
      {picking && <RegionPicker sido={region?.sido ?? ""} sigungu={region?.sigungu ?? ""} onPick={pickRegion} onClose={() => setPicking(false)} />}
      {toast}
    </form>
  );
}

/** 등록한 뒤: 내 동네에 선수가 몇 명 있는지 보여 주고 선수 등록으로 잇는다. 이미 선수라면 친구를 부른다. */
function Done({ home, region, phone, say, toast }: { home: EarlyHome | null; region: { sido: string; sigungu: string }; phone: string; say: (text: string) => void; toast: React.ReactNode }) {
  const player = home?.player;
  return (
    <main className="relative flex min-h-dvh flex-col justify-end bg-black text-white">
      <Image src={hands} alt="" fill preload placeholder="blur" sizes="100vw" className="object-cover object-[30%_50%]" />
      <span className="absolute inset-0 bg-linear-to-b from-black/10 from-20% to-black/85" />
      <div className="relative mx-auto w-full max-w-[560px] px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
        <h1 className="text-[30px] leading-[1.28] font-bold tracking-[-1px]">
          등록했어요,
          <br />
          시즌 1에서 만나요
        </h1>
        <p className="mt-2 text-[16px] font-semibold">매치가 열리면 {phoneText(phone)}로 알려 드려요</p>
        {!player && (
          <>
            <p className="mt-7 text-[19px] font-bold tracking-[-0.4px]">{nearText(region.sigungu, home?.near)}</p>
            <p className="mt-1 text-[15px] font-medium text-white/80">1분이면 농구 카드가 생기고 동네 지도에 더해져요</p>
            <Link href={playerUrl(region)} className={`mt-4 ${cta}`}>
              {region.sigungu} 선수로 등록하기
            </Link>
          </>
        )}
        {home?.event && (
          <p className={`${player ? "mt-7" : "mt-6"} text-[16px] font-semibold`}>
            친구가 등록하면 {COUPON.amount} 쿠폰을 드려요
            <span className="mt-0.5 block text-[14px] font-medium text-white/80">{COUPON_RULE}</span>
          </p>
        )}
        <div className="mt-3 grid gap-1.5">
          <InviteButton code={home?.code} say={say}>같이 뛸 친구 부르기</InviteButton>
          <Link href={player ? "/map" : "/"} replace className="flex h-12 items-center justify-center text-[16px] font-semibold">
            {player ? "우리 동네 농구인 보기" : "나중에 할게요"}
          </Link>
        </div>
      </div>
      {toast}
    </main>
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

