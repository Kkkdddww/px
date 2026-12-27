"use client";

// 공유 링크 랜딩 /c/{slug}. 카톡에서 열린다. 화면 기준: docs/tapin-screens.md 6장.
// 첫 화면에서 스크롤 없이 상태 · 지도 · 갈게요가 보여야 한다.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { liveStatus, loadCourt, type CourtWithLive } from "@/lib/courts";
import { preloadKakao, shareToKakao, shareUrls } from "@/lib/kakaoShare";
import { addPlan, bumpPlan, cancelPlan, loadMyPlans, planTimeText, type MyPlan } from "@/lib/plans";
import { SHARE_HEADLINE, STATE_INK, STATE_TINT, shareMessage, statusLine } from "@/lib/share";
import { CourtMap } from "./CourtMap";
import { KakaoButton } from "./KakaoButton";
import { PlanChart } from "./PlanChart";
import { TimePicker } from "./TimePicker";
import { TapinMark } from "./TapinMark";

const CONDITION_LABEL: Record<string, string> = {
  wet: "바닥 젖음",
  lights_out: "조명 꺼짐",
  event: "행사·대관 중",
  no_net: "그물 없음",
};

export function CourtLanding({ slug }: { slug: string }) {
  const [court, setCourt] = useState<CourtWithLive | null | undefined>(undefined);
  const [now, setNow] = useState<Date | null>(null);
  const [myPlan, setMyPlan] = useState<MyPlan | null>(null);
  const [picking, setPicking] = useState(false);
  const [justPlanned, setJustPlanned] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(() => {
    loadCourt(slug)
      .then((c) => {
        setNow(new Date());
        setCourt(c);
      })
      .catch((e: unknown) => {
        console.error(e);
        setCourt(null);
      });
  }, [slug]);

  useEffect(() => {
    refresh();
    preloadKakao();
    // 카톡에서 열어 두고 보는 경우가 많아 1분마다 새로 받는다.
    const t = setInterval(refresh, 60_000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (!court) return;
    loadMyPlans(new Date()).then((list) => setMyPlan(list.find((p) => p.courtId === court.id) ?? null));
  }, [court?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = useMemo(() => (court && now ? liveStatus(court, now) : null), [court, now]);

  if (court === null) {
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-[22px] font-extrabold">코트를 찾지 못했어요</p>
          <p className="mt-2 text-[15px] font-medium text-t2">주소가 바뀌었거나 없어진 코트예요.</p>
          <Link href="/courts" className="mt-8 rounded-2xl bg-brand px-6 py-4 text-[16px] font-bold text-white">
            지도에서 코트 찾기
          </Link>
        </div>
      </Shell>
    );
  }
  if (!court || !now || !status) {
    return (
      <Shell>
        <p className="my-auto py-24 text-center text-[15px] font-semibold text-t3">불러오는 중…</p>
      </Shell>
    );
  }

  const headcount = court.live?.headcount ?? null;
  const message = shareMessage(court.name, headcount, status.state, status.freeHoop);
  const share = () =>
    shareToKakao({ message, description: `${court.name} · 탭인에서 지금 상황 보기`, ...shareUrls(court.slug) }).then(
      (r) => r === "copied" && setNotice("메시지와 링크를 복사했어요"),
    );

  const plan = async (at: Date) => {
    setPicking(false);
    const result = await addPlan(court.id, at, myPlan);
    if (result === "auth_disabled") return setNotice("지금은 등록할 수 없어요. (익명 로그인이 꺼져 있어요)");
    if (result === "unknown") return setNotice("등록하지 못했어요. 다시 시도해 주세요.");
    const t = new Date();
    setCourt((c) => c && bumpPlan(myPlan ? bumpPlan(c, myPlan.plannedAt, -1, t) : c, at, 1, t));
    setMyPlan(result);
    setJustPlanned(true);
    setNotice(null);
  };
  const cancel = async () => {
    if (!myPlan) return;
    if (!(await cancelPlan(myPlan))) return setNotice("취소하지 못했어요. 다시 시도해 주세요.");
    const t = new Date();
    setCourt((c) => c && bumpPlan(c, myPlan.plannedAt, -1, t));
    setMyPlan(null);
    setJustPlanned(false);
  };

  const dim = status.freshness === "stale";
  const when = myPlan ? planTimeText(myPlan.plannedAt, now) : null;

  return (
    <Shell slug={court.slug}>
      {/* 상태 */}
      <section className="mx-4 rounded-[26px] px-6 pt-6 pb-5" style={{ background: STATE_TINT[status.state] }}>
        <p className="text-sm font-bold text-t2">{court.name}</p>
        <p
          className="mt-2 text-[32px] leading-[1.25] font-extrabold tracking-[-1px]"
          style={{ color: dim ? "var(--color-t2)" : STATE_INK[status.state] }}
        >
          {SHARE_HEADLINE[status.state]}
        </p>
        <p className="mt-2 text-[15px] font-medium text-t2">
          {status.tentative ? "확인 중 · " : ""}
          {statusLine(headcount, status)}
          {dim ? " 기준" : ""}
        </p>
        {(court.live?.conditions ?? []).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {court.live!.conditions.map((c) => (
              <span key={c} className="rounded-lg bg-white/80 px-2 py-1 text-xs font-bold text-[#D04545]">
                ⚠ {CONDITION_LABEL[c] ?? c}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 작은 지도 + 길찾기 */}
      <div className="relative mx-4 mt-3 h-40 overflow-hidden rounded-[20px]">
        <CourtMap
          courts={[{ id: court.id, lat: court.lat, lng: court.lng, status, planBadge: null }]}
          selectedId={null}
          onSelect={noop}
        />
      </div>
      <div className="mx-4 mt-2 flex items-center justify-between">
        <span className="truncate text-[13px] font-medium text-t3">{court.address ?? ""}</span>
        <a
          href={`https://map.kakao.com/link/to/${encodeURIComponent(court.name)},${court.lat},${court.lng}`}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 rounded-[10px] bg-fill px-3 py-2 text-[13px] font-bold text-t2"
        >
          카카오맵 길찾기
        </a>
      </div>

      {/* 갈게요 */}
      <div className="mx-4 mt-4">
        {myPlan && when && (
          <p className="mb-2.5 flex items-center justify-between px-1 text-sm font-semibold text-t2">
            <span>
              <b className="text-brand-deep">{when}</b>
              {when === "지금" ? " 가는 중으로 표시했어요" : "에 간다고 표시했어요"}
            </span>
            <button type="button" onClick={cancel} className="text-t3 underline underline-offset-2">
              취소
            </button>
          </p>
        )}
        {justPlanned ? (
          <div className="rounded-[20px] bg-fill p-4">
            <p className="text-[15px] font-bold">친구도 부를까요?</p>
            <p className="mt-1 mb-3 text-sm font-medium text-t2">같이 가면 게임이 더 빨리 돼요</p>
            <KakaoButton onClick={share}>친구 부르기</KakaoButton>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="h-14 w-full rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press"
          >
            {myPlan ? "시간 바꾸기" : "갈게요"}
          </button>
        )}
        {notice && <p className="mt-2 text-center text-sm font-semibold text-t3">{notice}</p>}
      </div>

      {/* 오늘 갈 예정 */}
      <div className="mx-5">
        <PlanChart court={court} now={now} />
      </div>

      <div className="mx-4 mt-6 flex flex-col gap-2 pb-[max(24px,env(safe-area-inset-bottom))]">
        {!justPlanned && (
          <button type="button" onClick={share} className="h-12 rounded-2xl bg-fill text-[15px] font-bold text-t1">
            카카오톡으로 공유
          </button>
        )}
        <Link href={`/tapin?c=${court.slug}`} className="h-12 content-center rounded-2xl text-center text-[15px] font-bold text-t2">
          지금 코트에 있어요 · 탭인
        </Link>
        <Link href="/courts" className="text-center text-sm font-semibold text-t3 underline underline-offset-[3px]">
          다른 코트도 보기
        </Link>
        {court.is_sample && <p className="mt-2 text-center text-xs font-medium text-t4">샘플 코트예요. 실제 코트가 아니에요.</p>}
      </div>

      {picking && (
        <TimePicker now={now} lightsOff={court.lights_off} onClose={() => setPicking(false)} onPick={plan} />
      )}
    </Shell>
  );
}

function noop() {}

function Shell({ slug, children }: { slug?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-white">
      <header className="flex h-14 items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
        <Link href="/" aria-label="탭인 첫 화면" className="flex h-11 items-center">
          <TapinMark width={82} />
        </Link>
        <Link href={slug ? `/courts?c=${slug}` : "/courts"} className="text-sm font-bold text-t2">
          지도 보기
        </Link>
      </header>
      {children}
    </main>
  );
}
