"use client";

import { useEffect, useState } from "react";
import { dropEarly, loadEarlyRows, loadRegions, smsLink, type RegionRow } from "@/lib/admin";
import { LEVEL_LABEL, levelText, regionText, type Level } from "@/lib/card";
import { AREA_KEYS, AREA_NAMES, areasText, countBy, TIMES, timesText, topTimes, type AreaKey, type EarlyRow } from "@/lib/early";
import { phoneText } from "@/lib/match";
import { ctaGray, Failed, Loading, Notice, StepPage, sub, useToast } from "../MatchUi";

const SENT_KEY = "tapin.early.sent";
const readSent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) ?? "[]");
  } catch {
    return [];
  }
};

/** 사전등록: 어느 동네와 시간에 사람이 많은지 보고 체육관을 알아본다. 매치를 열면 한 명씩 문자를 보낸다. */
export function AdminEarly() {
  const [rows, setRows] = useState<EarlyRow[] | "failed" | null>(null);
  const [regions, setRegions] = useState<RegionRow[]>([]);
  useEffect(() => {
    Promise.all([loadEarlyRows(), loadRegions()])
      .then(([rows, regions]) => {
        setRegions(regions);
        setRows(rows);
      })
      .catch((e: unknown) => {
        console.error("사전등록 불러오기 실패:", e);
        setRows("failed");
      });
  }, []);
  return (
    <StepPage back="/admin">
      <h1 className="text-[26px] font-bold tracking-[-1px]">사전등록{Array.isArray(rows) && ` ${rows.length}명`}</h1>
      {rows === null ? (
        <Loading />
      ) : rows === "failed" ? (
        <Failed />
      ) : (
        <Regions list={regions} rows={rows} />
      )}
      {Array.isArray(rows) && (rows.length ? (
        <Body
          rows={rows}
          drop={(id) => {
            setRows(rows.filter((r) => r.id !== id));
            // 쿠폰을 거두면 부른 사람의 친구 수도 바뀐다.
            Promise.all([loadEarlyRows(), loadRegions()])
              .then(([rows, regions]) => {
                setRows(rows);
                setRegions(regions);
              })
              .catch((e: unknown) => console.error("사전등록 다시 불러오기 실패:", e));
          }}
        />
      ) : (
        <Notice title="아직 등록한 사람이 없어요" text="첫 화면이나 사전등록 링크를 친구에게 보내 보세요" />
      ))}
    </StepPage>
  );
}

function Body({ rows, drop }: { rows: EarlyRow[]; drop: (id: string) => void }) {
  const [text, setText] = useState(() => `(광고) [탭인] 시즌 1 매치가 열렸어요!\n${location.origin}\n그만 받으려면 ‘그만’이라고 답장해 주세요.`);
  const [area, setArea] = useState<AreaKey | null>(null);
  const [sent, setSent] = useState(readSent);
  const [asking, setAsking] = useState<string | null>(null);
  const { toast, say, copy } = useToast();
  const keep = (ids: string[]) => {
    setSent(ids);
    try {
      localStorage.setItem(SENT_KEY, JSON.stringify(ids));
    } catch {}
  };
  const remove = async (id: string, fake = false) => {
    try {
      await dropEarly(id, fake);
      drop(id);
    } catch (e) {
      console.error("사전등록 빼기 실패:", e);
      say("빼지 못했어요. 다시 시도해 주세요.");
    }
  };
  const known = rows.flatMap((r) => (r.level ? [[r.level.level]] : []));
  const [test, setTest] = useState(false);
  const people = rows.filter((r) => (!area || r.areas.includes(area)) && (!test || r.test));
  const done = people.filter((r) => sent.includes(r.id)).length;

  return (
    <>
      <Counts title="시간" list={countBy(TIMES, rows.map((r) => r.times))} />
      <Counts title="갈 수 있는 지역" list={countBy(AREA_NAMES, rows.map((r) => r.areas))} />
      {known.length > 0 && <Counts title={`레벨 (${known.length}명만 알아요)`} list={countBy<Level>(LEVEL_LABEL, known)} />}

      <section className="mt-9">
        <h2 className="text-[17px] font-bold">
          <label htmlFor="early-text">보낼 문자</label>
        </h2>
        <textarea id="early-text" value={text} onChange={(e) => setText(e.target.value)} rows={5} className="mt-2 w-full rounded-2xl bg-fill p-4 text-[16px] leading-relaxed font-medium outline-brand" />
        <p className={`mt-1.5 ${sub}`}>매치 주소로 바꿔 보내면 더 좋아요. 밤 9시부터 아침 8시까지는 보내지 마세요.</p>
        <label className="mt-5 block text-[17px] font-bold">
          받을 사람
          <select value={area ?? ""} onChange={(e) => setArea((e.target.value || null) as AreaKey | null)} className="mt-2 h-14 w-full rounded-2xl bg-fill px-4 text-[16px] font-semibold outline-brand">
            <option value="">모두 {rows.length}명</option>
            {AREA_KEYS.map((k) => (
              <option key={k} value={k}>
                {AREA_NAMES[k]} {rows.filter((r) => r.areas.includes(k)).length}명
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 flex min-h-11 items-center gap-3 text-[16px] font-semibold">
          <input type="checkbox" checked={test} onChange={(e) => setTest(e.target.checked)} className="h-[22px] w-[22px] shrink-0 accent-brand" />
          테스트 경기에 오겠다는 사람만 ({rows.filter((r) => r.test).length}명)
        </label>
        <button type="button" onClick={() => copy(people.map((r) => r.phone).join("\n"), `번호 ${people.length}개를 복사했어요`)} className={`mt-4 ${ctaGray}`}>
          번호 {people.length}개 복사
        </button>
      </section>

      <section className="mt-9">
        <div className="flex min-h-11 items-center justify-between">
          <h2 className="text-[17px] font-bold">
            한 명씩 보내기 {done} / {people.length}
          </h2>
          {done > 0 && (
            <button type="button" onClick={() => keep([])} className="h-11 text-[15px] font-semibold text-[#6B7684]">
              표시 지우기
            </button>
          )}
        </div>
        <ul>
          {people.map((r) => (
            <li key={r.id} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[17px] font-bold">{phoneText(r.phone)}</span>
                <span className="flex shrink-0 items-center gap-4 text-[16px]">
                  <button type="button" onClick={() => (asking === r.id ? remove(r.id) : setAsking(r.id))} className={`h-11 font-semibold ${asking === r.id ? "text-[#D04545]" : "text-[#6B7684]"}`}>
                    {asking === r.id ? "정말 빼기" : "빼기"}
                  </button>
                  <a href={smsLink(r.phone, text)} onClick={() => keep([...new Set([...sent, r.id])])} className={`flex h-11 items-center font-bold ${sent.includes(r.id) ? "text-[#6B7684]" : "text-[#B4531D]"}`}>
                    {sent.includes(r.id) ? "보냄" : "문자"}
                  </a>
                </span>
              </div>
              <p className={sub}>
                {r.sido && r.sigungu && `${regionText({ sido: r.sido, sigungu: r.sigungu })}에서 뛰어요`}
                {r.test && ", 테스트 경기 참가"}
                {r.sigungu && <br />}
                {timesText(r.times)}
                <br />
                {areasText(r.areas)}
                {r.level && `, ${levelText(r.level)}`}
                {!!r.friends && (
                  <>
                    <br />
                    친구 {r.friends}명을 불렀어요
                  </>
                )}
                {r.by && (
                  <>
                    <br />
                    {phoneText(r.by)} 초대로 왔어요
                  </>
                )}
              </p>
              {asking === r.id && r.by && (
                <button type="button" onClick={() => remove(r.id, true)} className="h-11 text-[16px] font-semibold text-[#D04545]">
                  가짜 번호예요. 쿠폰도 거둘게요
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      {toast}
    </>
  );
}

/** 체육관을 먼저 알아볼 동네. 사람이 많은 순서로, 그 동네 사람이 많이 고른 시간도 같이 보여 준다. */
function Regions({ list, rows }: { list: RegionRow[]; rows: EarlyRow[] }) {
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  return (
    <section className="mt-8">
      <div className="flex min-h-11 items-center justify-between">
        <h2 className="text-[17px] font-bold">체육관을 먼저 알아볼 동네</h2>
        {list.length > 5 && (
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="-mr-2 h-11 px-2 text-[15px] font-medium text-[#6B7684]">
            {all ? "접기" : "모두 보기"}
          </button>
        )}
      </div>
      <ol>
        {(all ? list : list.slice(0, 5)).map((r, i) => {
          const times = topTimes(rows, r.sido, r.sigungu);
          return (
            <li key={`${r.sido} ${r.sigungu}`} className="flex gap-3 py-2.5">
              <span className="w-5 shrink-0 text-[17px] leading-snug font-bold text-[#B4531D]">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-4 text-[17px] leading-snug font-bold">
                  {regionText(r)}
                  <span className="shrink-0">{r.people}명</span>
                </p>
                <p className={`mt-0.5 ${sub}`}>
                  사전등록 {r.early}명, 선수 등록 {r.players}명
                  {times.length > 0 && (
                    <>
                      <br />
                      {times.map((t) => `${t.name} ${t.count}명`).join(", ")}
                    </>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className={`mt-1 ${sub}`}>둘 다 등록한 사람은 한 번만 셌어요</p>
    </section>
  );
}

function Counts({ title, list }: { title: string; list: { key: string; name: string; count: number }[] }) {
  const top = Math.max(1, list[0].count);
  return (
    <section className="mt-8">
      <h2 className="text-[17px] font-bold">{title}</h2>
      <dl className="mt-2 grid gap-2.5">
        {list.map((r) => (
          <div key={r.key}>
            <div className="flex justify-between gap-4 text-[16px] font-semibold">
              <dt>{r.name}</dt>
              <dd className="shrink-0">{r.count}명</dd>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fill">
              <div className="h-full rounded-full bg-brand" style={{ width: `${(r.count / top) * 100}%` }} />
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
