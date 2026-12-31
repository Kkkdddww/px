"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { levelText } from "@/lib/card";
import { dayColor, holidayOf } from "@/lib/holidays";
import { preloadKakao, shareMatch } from "@/lib/kakaoShare";
import {
  averageLevel,
  canRefund,
  clock,
  dayKey,
  errorText,
  FACILITIES,
  feeText,
  gameText,
  GENDERS,
  holdText,
  leaveMatch,
  loadMatch,
  longDay,
  markSent,
  MATCH_LEVELS,
  monthDay,
  placeText,
  playText,
  refundUntil,
  setMatchCoupon,
  shortDay,
  weekdayOf,
  type MyMatch,
} from "@/lib/match";
import { Digits } from "./Drawn";
import { ShareIcon } from "./Icon";
import { KakaoButton } from "./KakaoButton";
import { LoginLine } from "./Login";
import { cta, ctaGray, Failed, Loading, Notice, Row, Rows, StepPage, sub, useToast, VenuePhoto } from "./MatchUi";
import css from "./pickup.module.css";
import { Cloth, Rail } from "./Rail";
import { Seats } from "./Seats";
import { Sheet } from "./Sheet";

const h1 = "text-[28px] leading-tight font-extrabold tracking-[-0.9px]";

export function MatchDetail({ id }: { id: string }) {
  const [state, setState] = useState<{ match: MyMatch | null; now: number } | "failed" | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const { toast, say, copy } = useToast();

  useEffect(() => {
    preloadKakao();
    loadMatch(id)
      .then((match) => setState({ match, now: Date.now() }))
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setState("failed");
      });
    // 떠난 화면이 그대로 남아 있다가 다시 보일 수 있어서 열어 둔 창을 닫는다.
    return () => setAsking(false);
  }, [id]);

  if (state === null || state === "failed" || !state.match)
    return (
      <StepPage back="/">
        {state === null ? (
          <Loading />
        ) : state === "failed" ? (
          <Failed />
        ) : (
          <Notice title="없는 픽업이에요">
            <Link href="/" className={ctaGray}>
              다른 픽업 보기
            </Link>
          </Notice>
        )}
      </StepPage>
    );

  const { match: m, now } = state;
  const me = m.me;
  const off = me?.discount ?? 0;
  const started = now >= Date.parse(m.starts_at);

  const run = async (work: () => Promise<MyMatch>) => {
    setBusy(true);
    try {
      setState({ match: await work(), now: Date.now() });
      return true;
    } catch (e) {
      console.error("매치 저장 실패:", e);
      say(errorText(e));
      loadMatch(id).then((match) => setState({ match, now: Date.now() })).catch(() => {});
      return false;
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };
  const invite = () => shareMatch(m, say);
  // 취소됐다는 말이 맨 위에 나온다.
  const leave = async () => (await run(() => leaveMatch(id))) && scrollTo(0, 0);

  const cancelSheet = asking && (
    <Sheet label="신청 취소" onClose={() => setAsking(false)}>
      <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">신청을 취소할까요?</h2>
      <p className="mt-2 text-[16px] font-medium text-t2">
        {me?.status === "waiting" || m.fee <= off
          ? "맡아 둔 자리가 다른 사람에게 넘어가요."
          : canRefund(m, now)
            ? "보낸 돈은 전액 돌려드려요. 돌려받을 계좌는 문자로 여쭤볼게요."
            : "픽업 2일 전이 지나서 환불이 어려울 수 있어요. 확인하고 문자로 알려 드릴게요."}
        {off > 0 && " 쿠폰은 다시 쓸 수 있어요."}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => setAsking(false)} className={ctaGray}>
          그대로 둘게요
        </button>
        <button type="button" disabled={busy} onClick={leave} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-50">
          취소할게요
        </button>
      </div>
    </Sheet>
  );

  // 돈을 보내야 하는 사람에게는 계좌부터 보여 준다.
  if (me && (me.status === "waiting" || me.status === "sent") && me.account && !started && m.status !== "canceled") {
    const waiting = me.status === "waiting";
    return (
      <StepPage
        back="/"
        foot={
          waiting ? (
            <div className="grid grid-cols-[1fr_1.4fr] gap-2.5">
              <button type="button" disabled={busy} onClick={() => run(() => markSent(id))} className={ctaGray}>
                보냈어요
              </button>
              <button type="button" onClick={() => copy(`${me.account!.bank} ${me.account!.number}`, "계좌를 복사했어요")} className={cta}>
                계좌 복사
              </button>
            </div>
          ) : (
            <KakaoButton onClick={invite}>친구도 부르기</KakaoButton>
          )
        }
      >
        <h1 className={h1}>
          {waiting ? (
            <>
              {feeText(m.fee - off)}을<br />
              보내 주세요
            </>
          ) : (
            <>
              입금을 확인하고
              <br />
              있어요
            </>
          )}
        </h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">
          {waiting ? `${me.hold_until ? holdText(me.hold_until, now) : ""} 자리를 맡아 둘게요` : "확인하면 ‘신청을 마쳤어요’라고 바뀌어요"}
        </p>
        <div className="mt-8">
          <Rows>
            <Row label="픽업">
              {shortDay(m.starts_at)} {clock(m.starts_at)}
            </Row>
            {(off > 0 || (waiting && !!m.coupon)) && (
              <Row label="쿠폰">
                {off > 0 && `${feeText(off)} 할인`}
                {waiting && (
                  <button type="button" disabled={busy} onClick={() => run(() => setMatchCoupon(id, !off))} className={`-my-2 h-11 pl-3 font-bold disabled:opacity-50 ${off ? "text-[#6B7684]" : "text-[#B4531D]"}`}>
                    {off ? "빼기" : `${feeText(m.coupon!)} 쓰기`}
                  </button>
                )}
              </Row>
            )}
            <Row label="은행">{me.account.bank}</Row>
            <Row label="계좌">
              <span className="select-all">{me.account.number}</span>
            </Row>
            <Row label="받는 사람">{me.account.holder}</Row>
            <Row label="보내는 이름">{me.name}</Row>
          </Rows>
        </div>
        <p className={`mt-4 ${sub}`}>픽업이 열리지 않으면 전액 돌려드려요</p>
        <LoginLine next={`/match/${id}`} className="mt-2">로그인하면 다른 휴대폰에서도 볼 수 있어요</LoginLine>
        <Cancel onClick={() => setAsking(true)} />
        {cancelSheet}
        {toast}
      </StepPage>
    );
  }

  const closed = m.status === "canceled" || m.status === "done" || started;
  const joined = me?.status === "paid";
  const status =
    m.status === "canceled"
      ? "취소된 픽업이에요"
      : me?.status === "refund"
        ? "신청을 취소했어요. 환불은 문자로 알려 드릴게요."
        : m.status === "done"
          ? "끝난 픽업이에요"
          : started
            ? "이미 시작한 픽업이에요"
            : null;
  const cut = closed || joined ? 0 : (m.coupon ?? 0);
  const canJoin = !closed && !joined && m.left > 0;

  return (
    <StepPage
      back="/"
      action={
        <button type="button" aria-label="공유하기" onClick={invite} className="-mr-2.5 flex h-11 w-11 items-center justify-center">
          <ShareIcon />
        </button>
      }
      foot={
        m.status === "done" && me?.attended ? (
          <Link href={`/match/${id}/after`} className={cta}>
            내 결과 보기
          </Link>
        ) : closed ? (
          <Link href="/" className={ctaGray}>
            다른 픽업 보기
          </Link>
        ) : joined ? (
          <KakaoButton onClick={invite}>친구도 부르기</KakaoButton>
        ) : canJoin ? (
          <div className="flex items-center gap-5">
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-full h-6 bg-linear-to-t from-white to-white/0" />
            <p className="shrink-0 text-[20px] leading-tight font-extrabold tracking-[-0.5px]">
              {feeText(m.fee - cut)}
              {cut > 0 && <span className="block text-[14px] font-medium tracking-normal text-t2">쿠폰 {feeText(cut)} 할인</span>}
            </p>
            <Link href={`/match/${id}/apply`} className={cta}>
              신청하기
            </Link>
          </div>
        ) : (
          <button type="button" disabled className={ctaGray}>
            마감됐어요
          </button>
        )
      }
    >
      {/* 목록의 막대와 같은 높이에 둔다 */}
      <div className="-mt-1">
        <Top match={m} closed={closed} />
      </div>
      {status && <p className="mt-4 text-[17px] font-bold text-[#B4531D]">{status}</p>}
      {m.venue?.photo_url && <VenuePhoto ink url={m.venue.photo_url} className="-mx-5 mt-5 h-[232px] sm:mx-0 sm:h-[300px]" />}
      {m.status !== "canceled" && <Joined match={m} joined={joined} closed={closed} />}
      <Facts match={m} closed={closed} now={now} onCopy={() => copy(m.venue!.address, "주소를 복사했어요")} />
      {joined && !closed && <Cancel onClick={() => setAsking(true)} />}
      {cancelSheet}
      {toast}
    </StepPage>
  );
}

/** 목록에서 고른 날의 배너가 그대로 걸려 있고, 그 옆에 몇 시, 어느 동네, 어떤 체육관인지 */
function Top({ match: m, closed }: { match: MyMatch; closed: boolean }) {
  const day = dayKey(m.starts_at);
  const holiday = holidayOf(day);
  const end = clock(Date.parse(m.starts_at) + m.minutes * 60_000);
  return (
    <Rail className={css.one}>
      <p className={`${css.day} ${closed ? (css[dayColor(day) ?? ""] ?? "") : css.on}`}>
        <span className="sr-only">
          {longDay(day)} {holiday}
        </span>
        <Cloth length={116}>
          <small aria-hidden>{monthDay(day).split(" ")[0]}</small>
          <Digits text={Number(day.slice(8))} height={26} />
          <em aria-hidden>{weekdayOf(day)}요일</em>
        </Cloth>
      </p>
      <div className="pt-[18px]">
        <p className="flex items-end gap-2.5 text-[15px] leading-none font-medium text-t2">
          <Digits text={clock(m.starts_at)} height={26} color="#191F28" />
          <span className="sr-only">{clock(m.starts_at)}부터</span>
          <span>{end}까지</span>
          {holiday && <span className="font-semibold text-[#C43434]" aria-hidden>{holiday}</span>}
        </p>
        <h1 className="mt-3 text-[24px] leading-[30px] font-extrabold tracking-[-0.9px]">{gameText(m)}</h1>
        <p className="mt-0.5 text-[16px] font-medium text-t2">{m.venue?.name ?? "체육관을 정하고 있어요"}</p>
      </div>
    </Rail>
  );
}

/** 몇 명이 신청했고 몇 자리가 남았는지 */
function Joined({ match: m, joined, closed }: { match: MyMatch; joined: boolean; closed: boolean }) {
  const applied = m.capacity - m.left;
  const hot = joined || (m.left > 0 && m.left <= 3);
  return (
    <div className="mt-6">
      <Seats match={m} joined={joined} closed={closed} height={14} />
      <p className="mt-2.5 flex justify-between text-[16px] font-bold tracking-[-0.3px]">
        <span>
          {applied ? `${applied}명 신청` : "첫 번째로 신청해 보세요"}
          {m.status === "confirmed" && !closed && ", 확정됐어요"}
        </span>
        {!closed && <span className={hot ? "text-[#B4531D]" : "text-t2"}>{joined ? "신청을 마쳤어요" : m.left ? `${m.left}자리 남음` : "마감"}</span>}
      </p>
    </div>
  );
}

/** 뛰기 전에 알아야 할 것. 정해지지 않은 것은 적지 않는다. */
function Facts({ match: m, closed, now, onCopy }: { match: MyMatch; closed: boolean; now: number; onCopy: () => void }) {
  const { venue } = m;
  const average = averageLevel(m.levels);
  const until = refundUntil(m);
  return (
    <dl className="mt-5">
      <Fact label="레벨" text={m.level === "any" ? (m.gender === "all" ? "남녀 누구나" : `${GENDERS[m.gender]} 누구나`) : `${MATCH_LEVELS[m.level]} 레벨, ${GENDERS[m.gender]}`}>
        {average && <p>신청한 사람 평균 {levelText(average)}</p>}
      </Fact>
      <Fact label="경기" text={playText(m)}>
        {!closed && <p>끝나면 득점과 평점이 남아요</p>}
      </Fact>
      <Fact label="위치" text={venue?.address || placeText(m)}>
        {venue?.address ? (
          <div className="-my-2.5 flex gap-5 text-[15px] font-bold tracking-normal text-[#B4531D]">
            <a href={`https://map.kakao.com/link/search/${encodeURIComponent(venue.address)}`} target="_blank" rel="noreferrer" className="flex h-11 items-center">
              지도 보기
            </a>
            <button type="button" onClick={onCopy} className="h-11">
              주소 복사
            </button>
          </div>
        ) : (
          !closed && <p>장소가 정해지면 문자로 알려 드려요</p>
        )}
      </Fact>
      {venue && (venue.facilities.length > 0 || venue.size) && (
        <Fact label="체육관" text={venue.facilities.map((f) => FACILITIES[f]).join(", ") || `코트 ${venue.size}`}>
          {venue.facilities.length > 0 && venue.size && <p>코트 {venue.size}</p>}
        </Fact>
      )}
      {venue?.guide && (
        <Fact label="가는 길">
          <Long text={venue.guide} />
        </Fact>
      )}
      {m.note && (
        <Fact label="안내">
          <Long text={m.note} />
        </Fact>
      )}
      {!closed && !m.fee && <Fact label="인원" text={`${m.min_paid}명부터 열려요`} />}
      {!closed && m.fee > 0 && (
        <Fact label="환불" text={now <= until ? `${monthDay(until)} ${clock(until)}까지 전액` : "지금은 어려울 수 있어요"}>
          <p>{m.status === "open" ? `${m.min_paid}명이 안 모이면` : "픽업이 취소되면"} 전액 돌려드려요</p>
        </Fact>
      )}
    </dl>
  );
}

const Fact = ({ label, text, children }: { label: string; text?: string; children?: React.ReactNode }) => (
  <div className={css.fact}>
    <dt>{label}</dt>
    <dd>
      {text}
      {children}
    </dd>
  </div>
);

/** 긴 안내는 세 줄만 먼저 보여 준다. */
function Long({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 90 || text.split("\n").length > 3;
  return (
    <>
      <p className={`whitespace-pre-line ${long && !open ? "line-clamp-3" : ""}`}>{text}</p>
      {long && !open && (
        <button type="button" onClick={() => setOpen(true)} className="-mb-2.5 -ml-2 h-11 px-2 text-[15px] font-bold tracking-normal text-[#B4531D]">
          더보기
        </button>
      )}
    </>
  );
}

const Cancel = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="mt-4 -ml-2 h-11 px-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
    신청 취소
  </button>
);
