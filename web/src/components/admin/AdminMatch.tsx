"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { levelText } from "@/lib/card";
import { addSignup, loadAdminMatch, loadDays, noticeText, payText, resultText, saveLevels, setMatchStatus, setSignup, smsLink, type AdminMatchData, type Signup } from "@/lib/admin";
import { clock, errorText, feeText, holdText, phoneText, placeText, shortDay } from "@/lib/match";
import { reviewLevels, type Review } from "@/lib/records";
import { stepName } from "@/lib/road";
import { vestText } from "@/lib/vest";
import { cta, ctaGray, Failed, field, Loading, StepPage, sub, useToast } from "../MatchUi";
import { Sheet } from "../Sheet";
import { LevelCheck } from "./LevelCheck";
import { ManagerSheet } from "./ManagerSheet";

const small = "flex h-11 shrink-0 items-center rounded-[14px] px-4 text-[15px] font-bold disabled:opacity-50";
const link = "py-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4";

/** 이 픽업에 온 사람들의 레벨. 첫 레벨처럼 확인할 것이 없는 레벨은 바로 저장한다. */
async function loadReviews(id: string): Promise<Review[]> {
  const reviews = reviewLevels(await loadDays(id));
  const save = reviews.flatMap((r) => (r.save ? [{ id: r.id, ...r.save }] : []));
  if (save.length) await saveLevels(save);
  return reviews;
}
/** reviews가 null이면 레벨만 불러오지 못한 것이다. */
async function loadAll(id: string): Promise<{ m: AdminMatchData; reviews: Review[] | null }> {
  const m = await loadAdminMatch(id);
  if (!m.recorded) return { m, reviews: [] };
  const reviews = await loadReviews(id).catch((e: unknown) => {
    console.error("레벨 확인 실패:", e);
    return null;
  });
  return { m, reviews };
}

export function AdminMatch({ id }: { id: string }) {
  const [state, setState] = useState<(Awaited<ReturnType<typeof loadAll>> & { now: number }) | "failed" | null>(null);
  const [busy, setBusy] = useState(false);
  const [person, setPerson] = useState<Signup | null>(null);
  const [sheet, setSheet] = useState<"cancel" | "add" | "manager" | null>(null);
  const { toast, say, copy } = useToast();

  const load = useCallback(() => loadAll(id).then((all) => setState({ ...all, now: Date.now() })), [id]);
  useEffect(() => {
    load().catch((e: unknown) => {
      console.error("신청자 불러오기 실패:", e);
      setState("failed");
    });
  }, [load]);

  if (state === null || state === "failed") return <StepPage back="/admin">{state ? <Failed /> : <Loading />}</StepPage>;

  const { m, reviews, now } = state;
  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      say(done);
      setPerson(null);
      setSheet(null);
    } catch (e) {
      console.error("매치 관리 저장 실패:", e);
      say(errorText(e));
    }
    await load().catch(() => {});
    setBusy(false);
  };

  const by = (...s: Signup["status"][]) => m.signups.filter((x) => s.includes(x.status));
  const paid = by("paid");
  const live = m.status === "open" || m.status === "confirmed";
  const started = Date.parse(m.starts_at) <= now;
  const need = m.min_paid - paid.length;
  const origin = location.origin;
  const everyone = m.status === "canceled" ? by("refund") : paid;
  const old = m.rule === undefined; // 새 평점을 담을 자리가 아직 DB에 없다
  const night = m.status === "confirmed" || (m.status === "open" && started) || m.status === "done"; // 기록지를 쓸 때

  return (
    <StepPage
      back="/admin"
      foot={
        night ? (
          <button type="button" disabled={old} onClick={() => setSheet("manager")} className={live && started ? cta : ctaGray}>
            {m.status === "done" ? "기록 고치기" : "매니저 링크"}
          </button>
        ) : live ? (
          <button type="button" disabled={busy} onClick={() => run(() => setMatchStatus(id, "confirmed"), "확정했어요. 안내 문자를 보내 주세요.")} className={need > 0 ? ctaGray : cta}>
            코트를 결제했어요, 확정하기
          </button>
        ) : undefined
      }
    >
      <h1 className="text-[28px] font-extrabold tracking-[-0.9px]">
        {shortDay(m.starts_at)} {clock(m.starts_at)}
      </h1>
      <p className="mt-1 text-[16px] font-medium text-[#6B7684]">
        {placeText(m)}
        {m.venue ? "" : ", 체육관 미정"} · 입금 {paid.length}명 · {m.status === "canceled" ? "취소됨" : m.status === "done" ? "끝남" : `${m.left}자리 남음`}
      </p>
      {night && old && (
        <p className="mt-4 rounded-2xl bg-brand-tint px-4 py-3 text-[15px] font-bold text-[#B4531D]">기록지를 쓰려면 Supabase에서 20270116000000_rating.sql을 먼저 실행해 주세요.</p>
      )}
      {live && !started && (
        <p className="mt-4 rounded-2xl bg-brand-tint px-4 py-3 text-[15px] font-bold text-[#B4531D]">
          {m.status === "confirmed"
            ? "확정한 픽업이에요. 입금한 사람에게 안내 문자를, 매니저에게 링크를 보내 주세요."
            : need > 0
              ? `${need}명 더 입금하면 코트를 결제하세요. 아직 결제하지 마세요.`
              : m.venue
                ? "코트를 결제할 때예요. 결제한 뒤 아래 버튼을 눌러 주세요."
                : "코트를 결제할 때예요. ‘고치기’에서 체육관을 정한 뒤 확정해 주세요."}
        </p>
      )}

      {!reviews && <p className="mt-4 rounded-2xl bg-brand-tint px-4 py-3 text-[15px] font-bold text-[#B4531D]">레벨을 불러오지 못했어요. 새로고침해 주세요.</p>}
      <LevelCheck reviews={reviews ?? []} busy={busy} onAnswer={(r, hold) => run(() => saveLevels([{ id: r.id, hold }]), hold ? `${r.name}님 레벨은 그대로 둘게요` : `${r.name}님 레벨을 바꿨어요`)} />
      <Group hint={hint} onOpen={setPerson} title="돌려줄 돈" people={by("refund")}>
        {(s) => (
          <button type="button" disabled={busy} onClick={() => run(() => setSignup(s.id, "canceled"), `${s.name}님 환불을 끝냈어요`)} className={`${small} bg-brand text-white`}>
            돌려줬어요
          </button>
        )}
      </Group>
      <Group hint={hint} onOpen={setPerson} title="입금 확인할 사람" people={[...by("sent"), ...by("waiting")]}>
        {(s) =>
          live && (
            <button type="button" disabled={busy} onClick={() => run(() => setSignup(s.id, "paid"), `${s.name}님 입금을 확인했어요`)} className={`${small} ${s.status === "sent" ? "bg-brand text-white" : "bg-fill text-t2"}`}>
              입금 확인
            </button>
          )
        }
      </Group>
      <Group hint={hint} onOpen={setPerson} title="입금한 사람" people={paid}>
        {(s) =>
          m.status === "done" && s.attended ? (
            <a href={smsLink(s.phone, resultText(m, s, origin))} className={`${small} bg-fill text-t2`}>
              결과 문자
            </a>
          ) : (
            <span className="text-[15px] font-medium text-[#6B7684]">{m.status === "done" ? "안 왔어요" : phoneText(s.phone)}</span>
          )
        }
      </Group>
      <Group hint={hint} onOpen={setPerson} title="기한이 지난 사람" people={live ? by("expired") : []}>
        {(s) =>
          live && (
            <button type="button" disabled={busy} onClick={() => run(() => setSignup(s.id, "paid"), `${s.name}님 입금을 확인했어요`)} className={`${small} bg-fill text-t2`}>
              입금 확인
            </button>
          )
        }
      </Group>
      {!m.signups.length && <p className="mt-10 text-center text-[16px] font-medium text-t2">아직 신청한 사람이 없어요</p>}

      <div className="mt-8 border-t border-line pt-5">
        {everyone.length > 0 && m.status !== "done" && (
          <div className="mb-3 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => copy(noticeText(m, origin), "안내 문자를 복사했어요")} className={ctaGray}>
              안내 문자 복사
            </button>
            <button type="button" onClick={() => copy(everyone.map((s) => s.phone).join(", "), `${everyone.length}명 번호를 복사했어요`)} className={ctaGray}>
              번호 복사
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-x-5">
          <Link href={`/match/${id}`} className={link}>
            손님 화면 보기
          </Link>
          {live && (
            <>
              <Link href={`/admin/${id}/edit`} className={link}>
                고치기
              </Link>
              <button type="button" onClick={() => setSheet("add")} className={link}>
                사람 직접 넣기
              </button>
              <button type="button" onClick={() => setSheet("cancel")} className={`${link} text-[#D04545]!`}>
                픽업 취소
              </button>
            </>
          )}
        </div>
      </div>

      {person && (
        <Sheet label={person.name} onClose={() => setPerson(null)}>
          <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">{person.name}</h2>
          <p className={`mt-1 ${sub}`}>
            {phoneText(person.phone)} · 지금까지 {person.played}번 뛰었어요{person.level && ` · ${levelText(person.level)}`}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <a href={`tel:${person.phone}`} className={ctaGray}>
              전화하기
            </a>
            <a href={smsLink(person.phone, person.status === "waiting" || person.status === "expired" ? payText(m, origin, person.discount) : m.status === "done" ? resultText(m, person, origin) : "")} className={ctaGray}>
              문자 보내기
            </a>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5">
            {live && person.status === "paid" && (
              <button type="button" disabled={busy} onClick={() => run(() => setSignup(person.id, "sent"), "입금 확인을 되돌렸어요")} className={link}>
                입금 확인 되돌리기
              </button>
            )}
            {live && person.status !== "refund" && (
              <button type="button" disabled={busy} onClick={() => run(() => setSignup(person.id, "canceled"), `${person.name}님을 뺐어요`)} className={`${link} text-[#D04545]!`}>
                {person.status === "paid" && m.fee ? "환불하고 빼기" : "신청에서 빼기"}
              </button>
            )}
          </div>
        </Sheet>
      )}
      {sheet === "cancel" && (
        <Sheet label="픽업 취소" onClose={() => setSheet(null)}>
          <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">픽업을 취소할까요?</h2>
          <p className="mt-2 text-[16px] font-medium text-t2">
            되돌릴 수 없어요. {m.fee && paid.length + by("sent").length ? `돈을 보낸 ${paid.length + by("sent").length}명이 ‘돌려줄 돈’에 남아요. ` : ""}안내 문자는 직접 보내야 해요.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setSheet(null)} className={ctaGray}>
              그대로 둘게요
            </button>
            <button type="button" disabled={busy} onClick={() => run(() => setMatchStatus(id, "canceled"), "픽업을 취소했어요")} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-50">
              취소할게요
            </button>
          </div>
        </Sheet>
      )}
      {sheet === "manager" && <ManagerSheet match={m} copy={copy} onClose={() => setSheet(null)} />}
      {sheet === "add" && <AddSheet fee={m.fee} busy={busy} onClose={() => setSheet(null)} onAdd={(n, p) => run(() => addSignup(id, n, p), `${n}님을 넣었어요`)} />}
      {toast}
    </StepPage>
  );

  function hint(s: Signup): string {
    const pay = s.discount ? `쿠폰 빼고 ${feeText(m!.fee - s.discount)} · ` : "";
    if (s.status === "sent") return `${pay}보냈어요를 눌렀어요`;
    if (s.status === "waiting") return s.hold_until ? `${pay}${holdText(s.hold_until, now)} 기다려요` : "";
    if (s.status === "expired") return "입금 기한이 지나서 자리가 풀렸어요";
    if (s.no != null && s.team != null) {
      const r = reviews?.find((x) => x.id === s.id);
      return [vestText(s.team, s.no), r && r.level >= 0 && `${r.first === null ? "" : "첫 레벨 "}${stepName(r.level)}`].filter(Boolean).join(" · ");
    }
    if (s.status === "refund") return `${feeText(m.fee - (s.discount ?? 0))} · ${s.late ? "환불 기한이 지나서 취소했어요" : "전액 환불"}`;
    return "";
  }
}

function Group({ title, people, hint, onOpen, children }: { title: string; people: Signup[]; hint: (s: Signup) => string; onOpen: (s: Signup) => void; children: (s: Signup) => React.ReactNode }) {
  if (!people.length) return null;
  return (
    <section className="mt-7">
      <h2 className="mb-1 text-[15px] font-bold text-[#6B7684]">
        {title} {people.length}
      </h2>
      {people.map((s) => (
        <div key={s.id} className="flex min-h-[60px] items-center justify-between gap-3">
          <button type="button" onClick={() => onOpen(s)} className="min-w-0 flex-1 py-2 text-left">
            <span className="block text-[17px] font-bold">{s.name}</span>
            {hint(s) && <span className="block text-[14px] font-medium text-[#6B7684]">{hint(s)}</span>}
          </button>
          {children(s)}
        </div>
      ))}
    </section>
  );
}

function AddSheet({ fee, busy, onClose, onAdd }: { fee: number; busy: boolean; onClose: () => void; onAdd: (name: string, phone: string) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <Sheet label="사람 직접 넣기" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(name.trim(), phone);
        }}
      >
        <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">사람 직접 넣기</h2>
        <p className={`mt-1 ${sub}`}>{fee ? "돈을 이미 받은 사람으로 들어가요. " : ""}본인이 동의한 번호만 넣어 주세요.</p>
        <label className="mt-5 block text-[15px] font-bold">
          이름
          <input required maxLength={20} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="mt-4 block text-[15px] font-bold">
          전화번호
          <input required type="tel" inputMode="numeric" value={phoneText(phone)} onChange={(e) => setPhone(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className={`mt-6 ${cta}`}>
          넣기
        </button>
      </form>
    </Sheet>
  );
}
