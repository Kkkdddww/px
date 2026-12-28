"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { preloadKakao, shareToKakao } from "@/lib/kakaoShare";
import {
  canRefund, clock, errorText, FACILITIES, feeText, GENDERS, holdText, leaveMatch, lengthText, levelShare, loadMatch, longDay, markSent, MATCH_LEVELS, placeText, setMatchCoupon,
  shortDay, teamsText, timeText, type MyMatch,
} from "@/lib/match";
import { LEVEL_LABEL, LEVELS, levelText } from "@/lib/card";
import { Icon, type IconName } from "./Icon";
import { KakaoButton } from "./KakaoButton";
import { BackLink, cta, ctaGray, Failed, Loading, Notice, Row, Rows, StepPage, sub, useToast, VenuePhoto } from "./MatchUi";
import { LoginLine } from "./Login";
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
  const invite = async () => {
    const result = await shareToKakao({
      message: `${longDay(m.starts_at)} ${timeText(m.starts_at)}에 같이 농구할래요?`,
      description: `${placeText(m)} · ${feeText(m.fee)}`,
      url: `${location.origin}/match/${m.id}`,
      imageUrl: `${location.origin}/brand/share.jpg`,
      button: "픽업 보기",
    });
    if (result === "copied") say("링크를 복사했어요");
  };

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
        <button type="button" disabled={busy} onClick={() => run(() => leaveMatch(id))} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-50">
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
            : joined
              ? "신청을 마쳤어요"
              : null;

  const button =
    m.status === "done" && me?.attended ? (
      <Link href={`/match/${m.id}/after`} className={cta}>
        내 결과 보기
      </Link>
    ) : closed ? (
      <Link href="/" className={ctaGray}>
        다른 픽업 보기
      </Link>
    ) : joined ? (
      <KakaoButton onClick={invite}>친구도 부르기</KakaoButton>
    ) : m.left ? (
      <Link href={`/match/${m.id}/apply`} className={cta}>
        신청하기
      </Link>
    ) : (
      <button type="button" disabled className={ctaGray}>
        마감됐어요
      </button>
    );
  const mapUrl = m.venue?.address && `https://map.kakao.com/link/search/${encodeURIComponent(m.venue.address)}`;
  const share = (
    <button type="button" aria-label="공유하기" onClick={invite} className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center text-t2">
      <Icon name="share" />
    </button>
  );
  const cut = closed || joined ? 0 : (m.coupon ?? 0);
  const price = feeText(m.fee - cut);
  const levels = levelShare(m.levels);
  const applied = m.capacity - m.left;

  return (
    <main className="min-h-dvh bg-white">
      <div className="mx-auto max-w-[1104px] lg:px-5">
        <div className="hidden items-center justify-between py-3 lg:flex">
          <BackLink href="/" label="픽업 목록으로" />
          {share}
        </div>
        <div className="relative">
          <VenuePhoto url={m.venue?.photo_url} className="h-[230px] w-full sm:h-[320px] lg:h-[380px] lg:rounded-[20px]" />
          <div className="absolute top-[max(8px,env(safe-area-inset-top))] left-3 rounded-full bg-white/90 lg:hidden [&_a]:ml-0">
            <BackLink href="/" label="픽업 목록으로" />
          </div>
        </div>

        <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-12">
          <div className="px-5 pb-8 lg:px-0">
            <header className="pt-6 lg:hidden">
              {status && <Status>{status}</Status>}
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-[24px] leading-snug font-extrabold tracking-[-0.7px]">
                  {shortDay(m.starts_at)} {clock(m.starts_at)}
                </h1>
                {share}
              </div>
              <p className="text-[18px] font-bold">{placeText(m)}</p>
              <p className={`mt-0.5 ${sub}`}>{m.venue ? m.venue.address : "장소가 정해지면 문자로 알려 드려요"}</p>
            </header>

            <Section title="픽업 정보">
              <Grid>
                <Info icon="level">{m.level === "any" ? "모든 레벨" : `${MATCH_LEVELS[m.level]} 레벨`}</Info>
                <Info icon="people">{GENDERS[m.gender]}</Info>
                <Info icon="ball">{teamsText(m.capacity)}</Info>
                <Info icon="clock">{lengthText(m.minutes)}</Info>
                <Info icon="team">최대 {m.capacity}명</Info>
                <Info icon="check">{m.min_paid}명부터 열려요</Info>
              </Grid>
              {m.note && <p className="mt-5 text-[16px] leading-relaxed font-medium whitespace-pre-line text-t2">{m.note}</p>}
            </Section>

            {m.status !== "canceled" && (
              <Section title="같이 뛸 사람">
                <p className="text-[16px] font-medium text-t2">
                  {closed ? `${applied}명이 신청했어요` : applied ? `${applied}명 신청, ${m.left}자리 남았어요` : "아직 비어 있어요. 첫 번째로 신청해 보세요."}
                  {levels && (
                    <>
                      <br />
                      평균 레벨 <b className="font-extrabold text-t1">{levelText(levels.average)}</b>
                    </>
                  )}
                </p>
                <ul className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {LEVELS.map((l, i) => {
                    const percent = levels?.share[i].percent ?? 0;
                    return (
                      <li key={l}>
                        <span className="relative block h-[92px] overflow-hidden rounded-xl bg-fill sm:h-[112px]">
                          <span className="absolute inset-x-0 bottom-0 bg-brand" style={{ height: `${percent}%` }} />
                        </span>
                        <span className="mt-2.5 block text-[16px] font-extrabold">{levels ? `${percent}%` : "–"}</span>
                        <span className="block text-[13px] font-medium text-[#6B7684]">{LEVEL_LABEL[l]}</span>
                      </li>
                    );
                  })}
                </ul>
                {!levels && <p className={`mt-3 ${sub}`}>신청한 사람의 레벨이 모이면 채워져요</p>}
              </Section>
            )}

            {m.venue && (m.venue.size || m.venue.facilities.length > 0 || m.venue.guide) && (
              <Section title="체육관 정보">
                <Grid>
                  {m.venue.size && <Info icon="court">{m.venue.size}</Info>}
                  {m.venue.facilities.map((f) => (
                    <Info key={f} icon={f}>
                      {FACILITIES[f]}
                    </Info>
                  ))}
                </Grid>
                {m.venue.guide && <More text={m.venue.guide} />}
              </Section>
            )}

            <Section title="위치">
              <p className="text-[17px] font-bold">{placeText(m)}</p>
              {m.venue?.address ? (
                <>
                  <p className="mt-1 text-[16px] font-medium text-t2">{m.venue.address}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => copy(m.venue!.address, "주소를 복사했어요")} className="h-11 rounded-xl bg-fill px-4 text-[15px] font-bold text-t2">
                      주소 복사
                    </button>
                    <a href={mapUrl!} target="_blank" rel="noreferrer" className="flex h-11 items-center rounded-xl bg-fill px-4 text-[15px] font-bold text-t2">
                      지도 보기
                    </a>
                  </div>
                </>
              ) : (
                <p className="mt-1 text-[16px] font-medium text-t2">정확한 장소는 정해지면 문자로 알려 드려요</p>
              )}
            </Section>

            <Section title="이렇게 뛰어요">
              <ul className="grid list-disc gap-1.5 pl-5 text-[16px] font-medium text-t2 marker:text-t4">
                <li>온 사람을 비슷한 인원으로 나눠서 팀을 만들어요</li>
                <li>팀끼리 돌아가며 뛰고, 이긴 경기가 기록돼요</li>
                <li>끝나면 같이 뛴 사람에게 한마디를 남겨요. 받은 한마디는 내 시즌에 쌓여요</li>
              </ul>
            </Section>

            {m.fee > 0 && (
              <Section title="환불">
                <Rows>
                  <Row label="픽업 2일 전까지">전액 환불</Row>
                  <Row label="그 뒤에는">어려울 수 있어요</Row>
                  <Row label="픽업이 안 열리면">전액 환불</Row>
                </Rows>
              </Section>
            )}
            {joined && !closed && <Cancel onClick={() => setAsking(true)} />}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-6 mt-8 rounded-[20px] border border-line p-6">
              {status && <Status>{status}</Status>}
              <p className="text-[21px] font-extrabold tracking-[-0.5px]">
                {shortDay(m.starts_at)} {clock(m.starts_at)}
              </p>
              <p className="mt-2 text-[18px] font-bold">{placeText(m)}</p>
              <p className="mt-2 text-[18px] font-bold">{price}</p>
              {cut > 0 && <p className={sub}>쿠폰 {feeText(cut)} 뺀 값이에요</p>}
              <div className="mt-6">{button}</div>
              {!closed && !joined && m.left > 0 && <p className={`mt-3 text-center ${sub}`}>{m.left}자리 남았어요</p>}
            </div>
          </aside>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex items-center gap-4 border-t border-line bg-white px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:hidden">
        {!closed && !joined && (
          <p className="shrink-0">
            <span className="block text-[19px] font-extrabold tracking-[-0.4px]">{price}</span>
            <span className="block text-[14px] font-medium text-[#6B7684]">{cut > 0 ? "쿠폰 쓴 값" : `${m.left}자리 남음`}</span>
          </p>
        )}
        <div className="flex-1">{button}</div>
      </div>
      {cancelSheet}
      {toast}
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line py-8 last-of-type:border-0">
      <h2 className="mb-4 text-[19px] font-extrabold tracking-[-0.5px]">{title}</h2>
      {children}
    </section>
  );
}
const Grid = ({ children }: { children: React.ReactNode }) => <ul className="grid grid-cols-2 gap-x-4 gap-y-4">{children}</ul>;
const Info = ({ icon, children }: { icon: IconName; children: React.ReactNode }) => (
  <li className="flex items-center gap-3 text-[16px] font-medium text-t2">
    <Icon name={icon} />
    {children}
  </li>
);
const Status = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-4 rounded-2xl bg-brand-tint px-4 py-3 text-[16px] font-bold text-[#B4531D]">{children}</p>
);
const Cancel = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="mt-4 -ml-2 p-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
    신청 취소
  </button>
);

/** 긴 안내는 세 줄만 먼저 보여 준다. */
function More({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 90 || text.split("\n").length > 3;
  return (
    <>
      <p className={`mt-6 text-[16px] leading-relaxed font-medium whitespace-pre-line text-t2 ${long && !open ? "line-clamp-3" : ""}`}>{text}</p>
      {long && !open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-4 h-11 w-full rounded-xl bg-fill text-[15px] font-bold text-t2">
          더보기
        </button>
      )}
    </>
  );
}
