"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { finishTo } from "@/lib/back";
import { loadAdminMatch, nextGame, pairs, record, saveGames, savePeople, setMatchStatus, shuffleTeams, TEAMS, type AdminMatchData, type Game, type Signup } from "@/lib/admin";
import { clock, errorText, shortDay, teamCount } from "@/lib/match";
import { cta, ctaGray, Failed, Loading, StepPage, sub, useToast } from "../MatchUi";
import { Check } from "../MatchAfter";

const h1 = "text-[28px] leading-tight font-extrabold tracking-[-0.9px]";

export function AdminPlay({ id }: { id: string }) {
  const router = useRouter();
  const [match, setMatch] = useState<AdminMatchData | "failed" | null>(null);
  const [people, setPeople] = useState<Signup[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();
  // 빨리 눌러도 누른 순서대로 저장한다.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    loadAdminMatch(id)
      .then((m) => {
        setMatch(m);
        setPeople(m.signups.filter((s) => s.status === "paid"));
        setGames(m.games);
        setPlaying(m.games.length > 0);
      })
      .catch((e: unknown) => {
        console.error("출석 불러오기 실패:", e);
        setMatch("failed");
      });
    // 떠난 화면이 그대로 남아 있다가 다시 보일 수 있어서 버튼을 되돌린다.
    return () => setBusy(false);
  }, [id]);

  const back = `/admin/${id}`;
  if (match === null || match === "failed") return <StepPage back={back}>{match ? <Failed /> : <Loading />}</StepPage>;

  const save = (work: () => Promise<unknown>) => {
    const next = queue.current.then(work);
    queue.current = next.catch((e: unknown) => {
      console.error("기록 저장 실패:", e);
      say("저장하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.");
    });
  };
  const changePeople = (next: Signup[]) => {
    setPeople(next);
    save(() => savePeople(id, next.map(({ id, attended, team }) => ({ id, attended, team }))));
  };
  const changeGames = (next: Game[]) => {
    setGames(next);
    save(() => saveGames(id, next));
  };

  const here = people.filter((p) => p.attended);
  const teams = Math.max(teamCount(here.length), ...here.map((p) => (p.team ?? 0) + 1));

  if (!playing) {
    const ready = here.length >= 2 && here.every((p) => p.team !== null) && new Set(here.map((p) => p.team)).size > 1;
    return (
      <StepPage
        back={back}
        foot={
          <div className="grid grid-cols-[1fr_1.4fr] gap-2.5">
            <button type="button" disabled={here.length < 2} onClick={() => changePeople(shuffleTeams(people))} className={ready ? ctaGray : cta}>
              팀 섞기
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                if (!games.length) changeGames([nextGame([], teams)]);
                setPlaying(true);
                scrollTo(0, 0);
              }}
              className={ready ? cta : ctaGray}
            >
              경기 기록하기
            </button>
          </div>
        }
      >
        <h1 className={h1}>누가 왔나요?</h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">
          {people.length}명 중 {here.length}명 왔어요{here.length ? ". 팀을 누르면 바꿀 수 있어요." : ""}
        </p>
        <ul className="mt-4 divide-y divide-line">
          {people.map((p) => (
            <li key={p.id} className="flex items-center">
              <button
                type="button"
                aria-pressed={p.attended}
                aria-label={`${p.name} 출석`}
                onClick={() => changePeople(people.map((x) => (x.id === p.id ? { ...x, attended: !x.attended, team: null } : x)))}
                className="order-2 flex h-[54px] w-11 items-center justify-end"
              >
                <Check on={p.attended} />
              </button>
              <span className="flex-1 text-[17px] font-bold">{p.name}</span>
              {p.attended && (
                <button
                  type="button"
                  aria-label={`${p.name} 팀 바꾸기`}
                  onClick={() => changePeople(people.map((x) => (x.id === p.id ? { ...x, team: x.team === null ? 0 : (x.team + 1) % teams } : x)))}
                  className="h-11 rounded-[14px] px-3 text-[15px] font-bold text-t2"
                >
                  {p.team === null ? "팀 없음" : TEAMS[p.team]}
                </button>
              )}
            </li>
          ))}
        </ul>
        {!people.length && <p className="mt-10 text-center text-[16px] font-medium text-t2">입금한 사람이 없어요</p>}
        {toast}
      </StepPage>
    );
  }

  const order = pairs(teams);
  const finish = async () => {
    setBusy(true);
    await queue.current;
    try {
      // 저장이 한 번이라도 밀렸을 수 있으니 끝내기 전에 지금 화면 그대로 다시 저장한다.
      await savePeople(id, people.map(({ id, attended, team }) => ({ id, attended, team })));
      await saveGames(id, games.filter((g) => g.winner !== null));
      if (match.status !== "done") await setMatchStatus(id, "done");
      finishTo(router, back);
    } catch (e) {
      console.error("매치 끝내기 실패:", e);
      say(errorText(e));
      setBusy(false);
    }
  };

  return (
    <StepPage back={back} foot={<button type="button" disabled={busy} onClick={finish} className={cta}>{match.status === "done" ? "저장하기" : "매치 끝내기"}</button>}>
      <h1 className={h1}>
        이긴 팀을
        <br />
        눌러 주세요
      </h1>
      <p className="mt-2 text-[16px] font-medium text-[#6B7684]">
        {shortDay(match.starts_at)} {clock(match.starts_at)} · 비기면 비워 두세요
      </p>
      <div className="mt-5 grid gap-2.5">
        {games.map((g, i) => (
          <div key={i} className="grid grid-cols-[72px_1fr_1fr] items-center gap-2">
            <button
              type="button"
              disabled={order.length < 2}
              aria-label={`${i + 1}경기 팀 바꾸기`}
              onClick={() => {
                const at = order.findIndex(([a, b]) => a === g.a && b === g.b);
                const [a, b] = order[(at + 1) % order.length];
                changeGames(games.map((x, j) => (j === i ? { a, b, winner: null } : x)));
              }}
              className={`h-12 text-left text-[16px] font-bold ${order.length > 1 ? "underline decoration-t4 underline-offset-4" : ""}`}
            >
              {i + 1}경기
            </button>
            {[g.a, g.b].map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={g.winner === t}
                onClick={() => changeGames(games.map((x, j) => (j === i ? { ...x, winner: x.winner === t ? null : t } : x)))}
                className={`h-12 rounded-[14px] text-[16px] font-bold ${g.winner === t ? "bg-t1 text-white" : "bg-fill text-t2"}`}
              >
                {TEAMS[t]}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-5">
        {games.length < 30 && (
          <button type="button" onClick={() => changeGames([...games, nextGame(games, teams)])} className="py-2.5 text-[16px] font-bold text-t2">
            경기 추가
          </button>
        )}
        {games.length > 1 && (
          <button type="button" onClick={() => changeGames(games.slice(0, -1))} className="py-2.5 text-[16px] font-medium text-[#6B7684]">
            마지막 경기 빼기
          </button>
        )}
      </div>
      {order.length > 1 && <p className={sub}>뛰는 팀이 다르면 ‘1경기’ 글자를 눌러 바꿔요</p>}
      <dl className="mt-6 grid grid-cols-2 gap-y-4 border-t border-line pt-5 min-[380px]:grid-cols-3">
        {Array.from({ length: teams }, (_, t) => {
          const r = record(games, t);
          return (
            <div key={t}>
              <dt className="text-[14px] font-medium text-[#6B7684]">{TEAMS[t]}</dt>
              <dd className="text-[19px] font-extrabold">
                {r.wins}승 {r.losses}패
              </dd>
            </div>
          );
        })}
      </dl>
      <button type="button" onClick={() => setPlaying(false)} className="mt-5 py-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
        출석과 팀 고치기
      </button>
      {toast}
    </StepPage>
  );
}
