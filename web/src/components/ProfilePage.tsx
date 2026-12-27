"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { levelText, POSITION_LABEL, radarPoint, regionText, STATS, type Card, type LevelStep, type Stats } from "@/lib/card";
import { loadMyCard } from "@/lib/cards";
import { deleteAccount, logout, moveRecords } from "@/lib/login";
import { bySeason, INTRO_POSITIONS, loadProfile, placeText, playStyle, PRAISE_TEXT, SKILL_PRAISES, seasonOf, shortDay, sumUp, timesText, whenText, type PastMatch, type Profile } from "@/lib/match";
import gym from "../../public/brand/gym.jpg";
import { Arrow, cta, ctaGray, Failed, ListRow, Loading, Notice, PhotoTop, Row, StepPage, sub, TabPage, useToast } from "./MatchUi";
import { LevelBadge } from "./LevelBadge";
import { CouponLink, useFreeCoupons } from "./Coupon";
import { LoginLine, useLogin } from "./Login";
import { Radar } from "./PlayerCard";
import { Sheet } from "./Sheet";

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
    moveRecords() // 로그인할 때 못 옮긴 기록이 있으면 다시 옮긴다
      .catch((e: unknown) => console.error("기록 옮기기 실패:", e))
      .then(() => Promise.all([loadProfile(), loadMyCard()]))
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

const step = ({ level, division }: LevelStep): LevelStep => ({ level, division });

/** 처음 답한 것보다 나중에 만든 농구 카드를, 카드보다 운영자가 맞춘 레벨을 먼저 쓴다. */
function whoAmI(profile: Profile | null, card: Card | null) {
  const intro = profile?.intro;
  const said = intro?.level && intro.division ? { level: intro.level, division: intro.division } : null;
  return {
    name: card?.name ?? intro?.name ?? profile?.name,
    level: profile?.level ?? card ?? said,
    position: card ? POSITION_LABEL[card.position] : intro?.position ? INTRO_POSITIONS[intro.position] : null,
  };
}

function Season({ profile, card, now }: Mine) {
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(false);
  const coupons = useFreeCoupons();
  const all = profile?.past ?? [];
  const season = seasonOf(now);
  const past = all.filter((m) => Date.parse(m.starts_at) >= season.from);
  const shown = sumUp(past);
  const style = playStyle(sumUp(all).stats, card?.position);
  const { name, level, position } = whoAmI(profile, card);
  const who = [name, level && levelText(level), position].filter(Boolean).join(", ");
  const words = praiseList(past);

  return (
    <>
      <PhotoTop
        image={gym}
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

      {coupons > 0 && (
        <Section title="내 쿠폰">
          <CouponLink count={coupons} />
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
      <LoginLine next="/profile">{past.length || profile?.upcoming.length || card ? "로그인하면 휴대폰을 바꿔도 시즌이 남아요" : "다른 휴대폰에서 뛴 적이 있나요?"}</LoginLine>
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
  const { name, level, position } = whoAmI(profile, card);
  return (
    <StepPage back="/profile">
      <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">내 정보</h1>
      {level && (
        <div className="mt-5 flex items-center gap-4">
          <LevelBadge {...step(level)} className="w-[84px]" />
          <div>
            <p className="text-[20px] font-bold tracking-[-0.5px]">{levelText(level)}</p>
            <p className={sub}>{profile?.level ? "매치를 보고 맞춘 레벨이에요" : "직접 고른 레벨이에요"}</p>
          </div>
        </div>
      )}
      {name || card ? (
        <dl className="mt-5">
          {name && <Row label="이름">{name}</Row>}
          {position && <Row label="포지션">{position}</Row>}
          {card && <Row label="지역">{regionText(card)}</Row>}
        </dl>
      ) : (
        <p className={`mt-3 ${sub}`}>매치를 신청하거나 농구 카드를 만들면 채워져요</p>
      )}
      <ul className="mt-6">
        {!card && profile?.intro && <Go href="/start?next=/profile/info">이름, 포지션, 레벨 바꾸기</Go>}
        <Go href={card ? "/me" : "/card/new"}>{card ? "내 농구 카드" : "농구 카드 만들기"}</Go>
        <Go href="/coupons">내 쿠폰</Go>
        <Go href="/level">레벨 안내</Go>
        <Go href="/map">우리 동네 농구인</Go>
        <Go href="/courts">야외 코트 지도</Go>
        <Go href="/faq">자주 묻는 질문</Go>
        <Go href="/refund">환불 규칙</Go>
      </ul>
      <Account />
    </StepPage>
  );
}

function Account() {
  const router = useRouter();
  const login = useLogin();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();
  if (!login) return null;
  if (!login.on)
    return login.ready ? <LoginLine next="/profile/info">지금 기록은 이 브라우저에서만 보여요</LoginLine> : <p className={`mt-6 ${sub}`}>기록은 이 브라우저에서만 보여요</p>;

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      router.replace("/profile");
    } catch (e) {
      console.error("계정 처리 실패:", e);
      const code = e instanceof Error ? e.message : "";
      say(
        code === "has_match"
          ? "신청한 매치나 돌려받을 돈이 있어요. 끝난 뒤에 탈퇴할 수 있어요."
          : code === "admin_account"
            ? "운영자 계정은 여기서 탈퇴할 수 없어요"
            : "처리하지 못했어요. 다시 시도해 주세요.",
      );
      setBusy(false);
      setAsking(false);
    }
  };
  return (
    <div className="mt-6">
      <p className={sub}>{login.name ? `카카오 ${login.name}님으로 로그인했어요` : "카카오로 로그인했어요"}</p>
      <div className="flex gap-5 text-[15px] font-semibold text-t2">
        <button type="button" disabled={busy} onClick={() => run(logout)} className="h-11">
          로그아웃
        </button>
        <button type="button" disabled={busy} onClick={() => setAsking(true)} className="h-11">
          탈퇴하기
        </button>
      </div>
      {asking && (
        <Sheet label="탈퇴하기" onClose={() => setAsking(false)}>
          <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">탈퇴할까요?</h2>
          <p className="mt-2 text-[16px] font-medium text-t2">농구 카드가 지워지고 내 시즌을 다시 볼 수 없어요. 되돌릴 수 없어요.</p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setAsking(false)} className={ctaGray}>
              그대로 둘게요
            </button>
            <button type="button" disabled={busy} onClick={() => run(deleteAccount)} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-50">
              탈퇴할게요
            </button>
          </div>
        </Sheet>
      )}
      {toast}
    </div>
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
