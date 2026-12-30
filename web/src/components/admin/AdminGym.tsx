"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { loadGym, logGym, openGym, saveGym, smsLink } from "@/lib/admin";
import { ASKS, bookingText, canDeal, dayText, dealText, evenText, firstText, formText, half, HOWS, nudgeText, OWNERS, phones, plusDays, STAGES, whenDay, type Contact, type Gym, type GymDetail, type How, type Stage, type Sure } from "@/lib/gyms";
import { clock, dayKey, feeText } from "@/lib/match";
import { Chip, cta, ctaGray, Failed, field, Loading, Notice, StepPage, sub, useToast } from "../MatchUi";
import { Sheet } from "../Sheet";
import { GymForm } from "./GymForm";

/** 코트 한 곳: 연락하고, 물어본 것을 적고, 약속이 되면 체육관으로 만든다 */
export function AdminGym({ id }: { id: string }) {
  const [data, setData] = useState<{ d: GymDetail; today: string } | "failed" | "gone" | null>(null);
  const [open, setOpen] = useState<"log" | "edit" | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, say, copy } = useToast();
  const load = useCallback(
    () =>
      loadGym(id).then(
        (d) => setData({ d, today: dayKey(Date.now()) }),
        (e: unknown) => {
          console.error("코트 불러오기 실패:", e);
          setData(e instanceof Error && /gym_not_found|uuid/.test(e.message) ? "gone" : "failed");
        },
      ),
    [id],
  );
  useEffect(() => {
    load();
  }, [load]);

  const back = "/admin/courts";
  if (data === null || typeof data === "string")
    return (
      <StepPage back={back}>
        {data === null ? (
          <Loading />
        ) : data === "failed" ? (
          <Failed />
        ) : (
          <Notice title="없는 코트예요">
            <Link href={back} className={ctaGray}>
              코트 목록 보기
            </Link>
          </Notice>
        )}
      </StepPage>
    );

  const { d, today } = data;
  const g = d.court;
  const makeVenue = async () => {
    setBusy(true);
    try {
      await openGym(id);
      await load();
      say("쓰는 곳으로 옮겼어요. 이제 픽업을 올릴 때 고를 수 있어요");
    } catch (e) {
      console.error("체육관 만들기 실패:", e);
      say("저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepPage
      back={back}
      action={
        <button type="button" onClick={() => setOpen("edit")} className="h-11 text-[15px] font-semibold text-[#6B7684]">
          고치기
        </button>
      }
      foot={
        <button type="button" onClick={() => setOpen("log")} className={cta}>
          연락한 것 적기
        </button>
      }
    >
      <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.9px]">{g.name}</h1>
      <p className={`mt-1.5 ${sub}`}>
        {g.region} {g.area} · {OWNERS[g.owner]} · {formText(g)}
      </p>
      <p className="mt-3 text-[17px] font-bold">
        {STAGES[g.stage]}
        {g.next_on && <span className={g.next_on <= today ? "text-[#B4531D]" : "text-t2"}>, 다음 연락 {whenDay(g.next_on, today)}</span>}
      </p>
      {g.paid === "no" && (
        <p className="mt-4 rounded-2xl bg-brand-tint p-4 text-[16px] leading-relaxed font-semibold text-[#B4531D]">참가비를 받는 모임은 안 된다고 적혀 있거나 들은 곳이에요. 시설이 괜찮다고 답하기 전에는 픽업을 열지 마세요.</p>
      )}

      <Ways g={g} />

      <section className="mt-9">
        <h2 className="text-[18px] font-extrabold">약속할 네 가지</h2>
        <dl className="mt-1">
          <Fact g={g} k="paid" label="참가비 받는 모임" value={g.paid === "ask" ? null : g.paid === "yes" ? "돼요" : "안 돼요"} />
          <Fact g={g} k="price" label="2시간 대관료" value={g.price === null ? null : feeText(g.price)} more={evenText(g, d.costs)} />
          <Fact g={g} k="free" label="무료 취소" value={g.free_days === null ? null : g.free_days ? `${g.free_days}일 전까지` : "당일까지"} />
          <Fact g={g} k="times" label="비는 시간" value={g.times || null} />
        </dl>
        <p className={`mt-2 ${sub}`}>
          {g.person && `이야기한 사람: ${g.person}. `}
          {g.sure.length < 4 && "흐린 글자는 조사한 값이라 아직 직접 확인하지 않았어요."}
        </p>
        {g.venue_id ? (
          <Link href={`/admin/new?venue=${g.venue_id}`} className={`mt-4 ${ctaGray}`}>
            이 코트로 픽업 올리기
          </Link>
        ) : (
          canDeal(g) && (
            <button type="button" disabled={busy} onClick={makeVenue} className={`mt-4 ${ctaGray}`}>
              쓰는 곳으로 정하기
            </button>
          )
        )}
      </section>

      {d.bookings.length > 0 && (
        <section className="mt-9">
          <h2 className="text-[18px] font-extrabold">여기서 여는 픽업</h2>
          <div className="divide-y divide-line">
            {d.bookings.map((b) => (
              <Link key={b.match_id} href={`/admin/${b.match_id}`} className="block py-3.5">
                <span className="block text-[17px] font-bold">{bookingText(b)}</span>
                <span className={`mt-0.5 block ${sub}`}>
                  입금 {b.paid}명
                  {b.last_day && (b.last_day >= today ? `, ${dayText(b.last_day)}까지 ${half(b.capacity)}명이 안 되면 무료로 취소` : ", 무료 취소는 끝났어요")}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Words g={g} detail={d} copy={copy} />

      <section className="mt-9">
        <h2 className="text-[18px] font-extrabold">연락한 기록</h2>
        {d.logs.length ? (
          <ol className="divide-y divide-line">
            {d.logs.map((l) => (
              <li key={l.id} className="py-3.5">
                <p className="text-[15px] font-semibold text-[#6B7684]">
                  {dayText(dayKey(l.at))} {clock(l.at)} {HOWS[l.how]}
                </p>
                <p className="mt-0.5 text-[17px] leading-relaxed font-medium whitespace-pre-line">{l.said || "적은 말이 없어요"}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className={`mt-1 ${sub}`}>아직 연락하지 않았어요</p>
        )}
      </section>

      <Found g={g} />

      {open === "log" && (
        <LogSheet
          g={g}
          today={today}
          onClose={() => setOpen(null)}
          save={async (p) => {
            await logGym(id, p);
            await load();
            setOpen(null);
            say("적었어요");
          }}
        />
      )}
      {open === "edit" && (
        <Sheet label="코트 고치기" onClose={() => setOpen(null)}>
          <GymForm
            title="코트 고치기"
            from={g}
            save={async (p) => {
              await saveGym(id, p);
              await load();
              setOpen(null);
              say("저장했어요");
            }}
          />
        </Sheet>
      )}
      {toast}
    </StepPage>
  );
}

/** 전화 걸기와 예약 페이지. 고객센터 번호뿐이면 예약 페이지에서 물어보는 게 빠르다 */
function Ways({ g }: { g: Gym }) {
  const list = phones(g.phone);
  const own = list.filter((p) => !p.desk);
  const half = "flex h-14 items-center justify-center rounded-2xl text-[17px] font-bold";
  return (
    <div className="mt-5">
      <div className="grid auto-cols-fr grid-flow-col gap-2.5">
        {own[0] && (
          <a href={`tel:${own[0].number}`} className={`${half} bg-t1 text-white`}>
            전화하기
          </a>
        )}
        {g.url && (
          <a href={g.url} target="_blank" rel="noreferrer" className={`${half} ${own[0] ? "bg-fill text-t2" : "bg-t1 text-white"}`}>
            예약 페이지
          </a>
        )}
      </div>
      {list.length > 0 && (
        <p className={`mt-2.5 ${sub}`}>
          {list.map((p, i) => (
            <span key={p.number}>
              {i > 0 && ", "}
              <a href={`tel:${p.number}`} className="underline underline-offset-4">
                {p.label}
              </a>
            </span>
          ))}
        </p>
      )}
      {!own[0] && list.length > 0 && <p className={`mt-1 ${sub}`}>코트 번호를 몰라요. 예약 페이지의 문의하기로 먼저 물어보세요.</p>}
    </div>
  );
}

function Fact({ g, k, label, value, more }: { g: Gym; k: Sure; label: string; value: string | null; more?: string | null }) {
  const sure = g.sure.includes(k);
  return (
    <div className="flex min-h-11 items-baseline justify-between gap-6 py-1.5 text-[17px]">
      <dt className="shrink-0 font-medium text-t2">{label}</dt>
      <dd className={`text-right ${sure ? "font-bold" : "font-medium text-[#6B7684]"}`}>
        {value ?? "물어보기"}
        {more && value && <span className={`block ${sub}`}>{more}</span>}
      </dd>
    </div>
  );
}

/** 전화할 때 할 말과 보낼 글 */
function Words({ g, detail, copy }: { g: Gym; detail: GymDetail; copy: (text: string, done: string) => void }) {
  const mobile = phones(g.phone).find((p) => p.mobile);
  const texts: [string, string][] = [
    ...(g.five !== false ? [["첫 문의, 5대5 18명", firstText("five", detail.costs)] as [string, string]] : []),
    ...(g.three !== false ? [["첫 문의, 3대3 12명", firstText("three", detail.costs)] as [string, string]] : []),
    ["답이 없을 때", nudgeText()],
    ...(canDeal(g) ? [["약속 정리", dealText(g)] as [string, string]] : []),
  ];
  return (
    <section className="mt-9">
      <h2 className="text-[18px] font-extrabold">전화할 때 물어볼 것</h2>
      <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-[17px] leading-relaxed font-medium marker:font-bold marker:text-[#6B7684]">
        {Object.values(ASKS).map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
      <h2 className="mt-7 text-[18px] font-extrabold">보낼 글</h2>
      <div className="mt-1 divide-y divide-line">
        {texts.map(([name, text]) => (
          <div key={name} className="flex min-h-[54px] items-center justify-between gap-3">
            <p className="text-[17px] font-semibold">{name}</p>
            <p className="flex shrink-0 gap-4 text-[16px] font-bold text-[#B4531D]">
              {mobile && (
                <a href={smsLink(mobile.number, text)} className="flex h-11 items-center">
                  문자
                </a>
              )}
              <button type="button" aria-label={`${name} 복사`} onClick={() => copy(text, "글을 복사했어요")} className="h-11">
                복사
              </button>
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 조사해 둔 내용 */
function Found({ g }: { g: Gym }) {
  const rows = ([["크기와 시설", g.shape], ["대관료", g.price_text], ["환불", g.refund_text], ["예약", g.book_text], ["규칙", g.paid_text], ["주소", g.address]] as const).filter(([, v]) => v);
  if (!rows.length) return null;
  return (
    <section className="mt-9">
      <h2 className="text-[18px] font-extrabold">조사한 내용</h2>
      {g.checked_on && <p className={`mt-0.5 ${sub}`}>{dayText(g.checked_on)}에 찾아본 내용이라 바뀌었을 수 있어요</p>}
      <dl className="mt-3 grid gap-4">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[15px] font-semibold text-[#6B7684]">{k}</dt>
            <dd className="mt-0.5 text-[16px] leading-relaxed font-medium break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** 단계마다 다시 연락하기 좋은 때 */
const NEXT: Record<Stage, number | null> = { new: 1, talk: 3, visit: 7, use: null, no: null };

function LogSheet({ g, today, onClose, save }: { g: Gym; today: string; onClose: () => void; save: (p: Contact) => Promise<void> }) {
  const stage0: Stage = g.stage === "new" ? "talk" : g.stage;
  const day = (n: number | null) => (n === null ? null : plusDays(today, n));
  const [p, setP] = useState<Contact>({ how: "call", said: "", stage: stage0, next_on: day(NEXT[stage0]), person: g.person, paid: null, price: null, free_days: null, times: "" });
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const set = (x: Partial<Contact>) => setP({ ...p, ...x });
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/\D/g, "")));
  const legend = "text-[15px] font-bold";
  return (
    <Sheet label="연락한 것 적기" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setState("busy");
          save(p).catch((err: unknown) => {
            console.error("연락 기록 실패:", err);
            setState("failed");
          });
        }}
      >
        <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">연락한 것 적기</h2>
        <div role="group" aria-label="어떻게" className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(HOWS) as How[]).map((h) => (
            <Chip key={h} on={p.how === h} onClick={() => set({ how: h })}>
              {HOWS[h]}
            </Chip>
          ))}
        </div>
        <label className="mt-5 block text-[15px] font-bold">
          무슨 말을 했나요?
          <textarea maxLength={1000} rows={3} placeholder="월요일 오전에 담당자가 다시 전화 주기로 함" value={p.said} onChange={(e) => set({ said: e.target.value })} className="mt-2 w-full rounded-2xl bg-fill p-4 text-[16px] font-medium outline-brand placeholder:text-t4" />
        </label>

        <h3 className="mt-6 text-[17px] font-extrabold">들은 것만 적어 주세요</h3>
        <fieldset className="mt-3">
          <legend className={legend}>참가비 받는 모임</legend>
          <div className="mt-2 flex gap-2">
            {(["yes", "no"] as const).map((v) => (
              <Chip key={v} on={p.paid === v} onClick={() => set({ paid: p.paid === v ? null : v, ...(v === "no" && p.paid !== v && { stage: "no", next_on: null }) })}>
                {v === "yes" ? "된대요" : "안 된대요"}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid grid-cols-2 gap-x-2.5 gap-y-4">
          <label className="min-w-0 text-[15px] font-bold">
            2시간 대관료(원)
            <input inputMode="numeric" maxLength={9} placeholder={g.price?.toLocaleString("ko-KR") ?? ""} value={p.price?.toLocaleString("ko-KR") ?? ""} onChange={(e) => set({ price: num(e.target.value) })} className={field} />
          </label>
          <label className="min-w-0 text-[15px] font-bold">
            무료 취소(며칠 전)
            <input inputMode="numeric" maxLength={2} placeholder={g.free_days?.toString() ?? ""} value={p.free_days ?? ""} onChange={(e) => set({ free_days: num(e.target.value) })} className={field} />
          </label>
          <label className="col-span-2 text-[15px] font-bold">
            비는 요일과 시간
            <input maxLength={200} placeholder={g.times || "토요일 저녁 7시부터 9시"} value={p.times} onChange={(e) => set({ times: e.target.value })} className={field} />
          </label>
          <label className="col-span-2 text-[15px] font-bold">
            이야기한 사람
            <input maxLength={40} placeholder="관장님" value={p.person} onChange={(e) => set({ person: e.target.value })} className={field} />
          </label>
        </div>

        <fieldset className="mt-6">
          <legend className="text-[17px] font-extrabold">이제 어디에 둘까요?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {(Object.keys(STAGES) as Stage[]).map((s) => (
              <Chip key={s} on={p.stage === s} onClick={() => set({ stage: s, next_on: day(NEXT[s]) })}>
                {STAGES[s]}
              </Chip>
            ))}
          </div>
        </fieldset>
        {p.stage !== "no" && (
          <fieldset className="mt-5">
            <legend className="text-[17px] font-extrabold">언제 다시 연락할까요?</legend>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {([["내일", 1], ["3일 뒤", 3], ["일주일 뒤", 7], ["안 해도 돼요", null]] as const).map(([t, n]) => (
                <Chip key={t} on={p.next_on === day(n)} onClick={() => set({ next_on: day(n) })}>
                  {t}
                </Chip>
              ))}
              <input type="date" aria-label="다음에 연락할 날" min={today} value={p.next_on ?? ""} onChange={(e) => set({ next_on: e.target.value || null })} className="h-11 rounded-full border border-line px-4 text-[15px] font-bold" />
            </div>
          </fieldset>
        )}
        <p role="alert" className="mt-2 min-h-6 text-[15px] font-semibold text-[#D04545]">
          {state === "failed" && "저장하지 못했어요. 적은 내용을 확인해 주세요."}
        </p>
        <button type="submit" disabled={state === "busy"} className={`mt-1 ${cta}`}>
          저장
        </button>
      </form>
    </Sheet>
  );
}
