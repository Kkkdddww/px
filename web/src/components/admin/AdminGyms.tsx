"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadGyms, saveCosts, saveGym } from "@/lib/admin";
import { bookingText, closing, dayText, due, evenText, formText, half, HOWS, inOrder, pick, STAGES, whenDay, type Costs, type Filter, type Gym, type GymList, type Stage } from "@/lib/gyms";
import { dayKey, feeText } from "@/lib/match";
import { Chip, cta, ctaGray, Failed, field, Loading, Notice, StepPage, sub, useToast } from "../MatchUi";
import { Sheet } from "../Sheet";
import { GymForm } from "./GymForm";

const PAGE = 30;

/** 빌릴 수 있는 코트를 모두 모아 두고, 오늘 연락할 곳부터 보여 준다 */
export function AdminGyms() {
  const [data, setData] = useState<{ list: GymList; today: string } | "failed" | "no_sql" | null>(null);
  const load = () =>
    loadGyms().then(
      (list) => setData({ list, today: dayKey(Date.now()) }),
      (e: unknown) => {
        console.error("코트 불러오기 실패:", e);
        setData(e instanceof Error && e.message.includes("admin_gyms") ? "no_sql" : "failed");
      },
    );
  useEffect(() => {
    load();
  }, []);

  return (
    <StepPage back="/admin">
      <h1 className="text-[28px] font-extrabold tracking-[-0.9px]">코트</h1>
      {data === null ? (
        <Loading />
      ) : data === "failed" ? (
        <Failed />
      ) : data === "no_sql" ? (
        <Notice title="코트 파일을 먼저 실행해 주세요" text="Supabase의 SQL Editor에 코트 SQL 파일을 붙여 넣고 Run을 누르면 여기에 목록이 나와요" />
      ) : (
        <Body {...data} reload={load} />
      )}
    </StepPage>
  );
}

function Body({ list, today, reload }: { list: GymList; today: string; reload: () => Promise<void> }) {
  const router = useRouter();
  const [f, setF] = useState<Filter>({ stage: "new", form: "all", region: "", q: "" });
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<"add" | "costs" | null>(null);
  const { toast, say } = useToast();
  const { costs, courts, bookings } = list;
  const set = (p: Partial<Filter>) => {
    setF({ ...f, ...p });
    setShown(PAGE);
  };
  const calls = due(courts, today);
  const ends = closing(bookings, today);
  const rows = inOrder(pick(courts, f), costs);
  const regions = [...new Set(courts.map((g) => g.region))];

  return (
    <>
      <section className="mt-5">
        <h2 className="text-[18px] font-extrabold">오늘 할 일</h2>
        {calls.length + ends.length === 0 ? (
          <p className={`mt-1 ${sub}`}>다시 연락하기로 한 곳이 없어요. 아래에서 지역을 고르고 위에서부터 다섯 곳에 연락해 보세요.</p>
        ) : (
          <div className="mt-1 divide-y divide-line">
            {ends.map((b) => {
              const need = half(b.capacity) - b.paid;
              return (
                <Link key={b.match_id} href={`/admin/${b.match_id}`} className="block py-3.5">
                  <span className="block text-[17px] font-bold">{bookingText(b)} 픽업, 열지 정하기</span>
                  <span className="mt-0.5 block text-[15px] font-semibold text-[#B4531D]">
                    {whenDay(b.last_day!, today)}까지만 무료로 취소돼요. {need > 0 ? `입금이 ${b.paid}명이라 ${need}명 더 필요해요` : `${b.paid}명이 입금했으니 그대로 열어요`}
                  </span>
                </Link>
              );
            })}
            {calls.map((g) => (
              <Link key={g.id} href={`/admin/courts/${g.id}`} className="block py-3.5">
                <span className="flex items-baseline justify-between gap-4">
                  <span className="text-[17px] font-bold">{g.name}</span>
                  <span className="shrink-0 text-[15px] font-bold text-[#B4531D]">{whenDay(g.next_on!, today)}</span>
                </span>
                <LastLine g={g} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-9">
        <input type="search" aria-label="코트 찾기" placeholder="이름이나 동네로 찾기" value={f.q} onChange={(e) => set({ q: e.target.value })} className={`${field} mt-0`} />
        {!f.q.trim() && (
          <div role="group" aria-label="단계" className="-mx-5 mt-4 flex gap-5 overflow-x-auto border-b border-line px-5 [scrollbar-width:none]">
            {(Object.keys(STAGES) as Stage[]).map((s) => (
              <button key={s} type="button" aria-pressed={f.stage === s} onClick={() => set({ stage: s })} className={`h-11 shrink-0 border-b-2 text-[16px] font-bold ${f.stage === s ? "border-t1" : "border-transparent text-[#6B7684]"}`}>
                {STAGES[s]} {courts.filter((g) => g.stage === s).length}
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {(["five", "three"] as const).map((k) => (
            <Chip key={k} on={f.form === k} onClick={() => set({ form: f.form === k ? "all" : k })}>
              {k === "five" ? "5대5" : "3대3"}
            </Chip>
          ))}
          {regions.length > 1 &&
            regions.map((r) => (
              <Chip key={r} on={f.region === r} onClick={() => set({ region: f.region === r ? "" : r })}>
                {r}
              </Chip>
            ))}
        </div>
        {rows.length ? (
          <ul className="mt-2 divide-y divide-line">
            {rows.slice(0, shown).map((g) => (
              <li key={g.id}>
                <Row g={g} costs={costs} found={!!f.q.trim()} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={`py-12 text-center ${sub}`}>{courts.length ? "여기에 맞는 코트가 없어요" : "아직 넣은 코트가 없어요"}</p>
        )}
        {rows.length > shown && (
          <button type="button" onClick={() => setShown(shown + PAGE)} className={`mt-3 ${ctaGray}`}>
            {rows.length - shown}곳 더 보기
          </button>
        )}
      </section>

      <p className={`mt-8 ${sub}`}>본전이 되는 인원이 적은 민간 코트가 위에 있어요. 공공 시설은 그다음이고, 참가비를 받지 말라고 적힌 곳은 맨 뒤예요.</p>
      <nav className="mt-3 flex gap-5 text-[15px] font-semibold text-[#6B7684]">
        <button type="button" onClick={() => setOpen("add")} className="py-2 underline underline-offset-4">
          코트 추가
        </button>
        <button type="button" onClick={() => setOpen("costs")} className="py-2 underline underline-offset-4">
          본전 계산 고치기
        </button>
      </nav>

      {open === "add" && (
        <Sheet label="코트 추가" onClose={() => setOpen(null)}>
          <GymForm
            title="코트 추가"
            save={async (p) => {
              const id = await saveGym(null, p);
              setOpen(null);
              router.push(`/admin/courts/${id}`);
            }}
          />
        </Sheet>
      )}
      {open === "costs" && (
        <CostsSheet
          costs={costs}
          onClose={() => setOpen(null)}
          done={() => {
            setOpen(null);
            say("저장했어요");
            reload();
          }}
        />
      )}
      {toast}
    </>
  );
}

const LastLine = ({ g }: { g: Gym }) =>
  g.last && (
    <span className={`mt-0.5 block truncate ${sub}`}>
      {dayText(dayKey(g.last.at))} {HOWS[g.last.how]}
      {g.last.said && `, ${g.last.said}`}
    </span>
  );

function Row({ g, costs, found }: { g: Gym; costs: Costs | null; found: boolean }) {
  const [text, hot] = g.paid === "no" ? ["참가비 안 돼요", true] : [evenText(g, costs) ?? "값 물어보기", false];
  return (
    <Link href={`/admin/courts/${g.id}`} className="block py-4">
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-[17px] leading-snug font-bold">{g.name}</span>
        <span className={`shrink-0 text-[15px] font-bold ${hot ? "text-[#B4531D]" : "text-t2"}`}>{found ? STAGES[g.stage] : text}</span>
      </span>
      <span className={`mt-0.5 block ${sub}`}>
        {[`${g.region} ${g.area}`, g.price !== null && `2시간 ${feeText(g.price)}`, formText(g)].filter(Boolean).join(" · ")}
      </span>
      <LastLine g={g} />
    </Link>
  );
}

function CostsSheet({ costs, onClose, done }: { costs: Costs | null; onClose: () => void; done: () => void }) {
  const [c, setC] = useState<Costs>(costs ?? { fee: 0, manager: 0 });
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const input = (k: keyof Costs, label: string, max: number) => (
    <label className="mt-4 block text-[15px] font-bold">
      {label}
      <input type="number" inputMode="numeric" required min={0} max={max} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.valueAsNumber || 0 })} onFocus={(e) => e.target.select()} className={field} />
    </label>
  );
  return (
    <Sheet label="본전 계산" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setState("busy");
          saveCosts(c).then(done, (err: unknown) => {
            console.error("본전 계산 저장 실패:", err);
            setState("failed");
          });
        }}
      >
        <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">본전 계산</h2>
        <p className="mt-1 text-[16px] font-medium text-t2">대관료와 매니저비를 더해서 참가비로 나눠요</p>
        {input("fee", "한 사람 참가비(원)", 100000)}
        {input("manager", "매니저비(원)", 1000000)}
        <p role="alert" className="mt-2 min-h-6 text-[15px] font-semibold text-[#D04545]">
          {state === "failed" && "저장하지 못했어요. 다시 시도해 주세요."}
        </p>
        <button type="submit" disabled={state === "busy"} className={`mt-1 ${cta}`}>
          저장
        </button>
      </form>
    </Sheet>
  );
}
