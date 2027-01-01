"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { madeUp } from "@/lib/draw";
import { loadLogin, loginUrl } from "@/lib/login";
import { claimMatch, errorText, loadAfter, loadMatches, loadProfile, sendPraises, type AfterMatch, type Match, type PastMatch, type PraiseKey } from "@/lib/match";
import { cta, ctaGray, Failed, Loading, Notice, StepPage, useToast } from "./MatchUi";
import { DayPage } from "./my/DayPage";
import { asksFor, PraiseBoard, type Player, type Praised } from "./PraiseBoard";

type Person = AfterMatch["people"][number];
const numbered = (p: Person): p is Person & Player => p.team != null && p.no != null;
/** 나와 함께 뛴 사람들. 번호를 나누지 않은 픽업이면 null */
function crewOf(a: AfterMatch): { me: Player; others: Player[] } | null {
  const others = a.people.filter(numbered);
  return a.team == null || a.no == null || !others.length ? null : { me: { id: "me", team: a.team, no: a.no }, others };
}
/** 이미 보낸 칭찬. 원 모양은 저장하지 않아서 새로 그린다 */
function praisedOf(a: AfterMatch): Praised {
  const crew = crewOf(a);
  const sent = Object.entries(a.vote?.praises ?? {});
  const list: Praised = {};
  for (const { key } of crew ? asksFor(crew.me, crew.others) : []) {
    const id = sent.find(([id, keys]) => keys.includes(key) && !Object.values(list).some((d) => d?.id === id))?.[0];
    if (id) list[key] = { id, shape: madeUp(key.length + 40) };
  }
  return list;
}

const NOTICES: Record<string, [title: string, text: string]> = {
  not_done: ["아직 끝나지 않은 픽업이에요", "끝나면 결과를 볼 수 있어요"],
  not_attended: ["뛴 기록을 찾지 못했어요", "신청할 때 쓴 카카오 계정인지 확인해 주세요. 로그인 없이 신청했다면 문자로 받은 링크로 들어와 주세요."],
  link_not_found: ["쓸 수 없는 링크예요", "문자로 받은 링크가 맞는지 확인해 주세요"],
  other_person: ["다른 사람의 링크예요", "이 브라우저에는 이미 내 기록이 있어요"],
  login_required: ["로그인이 필요해요", "이 기록은 카카오 계정에 있어요"],
  invalid_id: ["쓸 수 없는 링크예요", ""],
};
/** 체육관에서 QR을 찍으면 로그인하지 않은 브라우저로 열릴 때가 많다. */
const LOGIN_FIRST: [string, string] = ["로그인이 필요해요", "로그인 없이 신청했다면 문자로 받은 링크로 들어와 주세요"];

/** 문자로 받은 개인 링크(?t=)로 왔으면 그 기록을 이 브라우저에 붙이고 불러온다. */
async function loadResult(id: string): Promise<AfterMatch> {
  const token = new URLSearchParams(location.search).get("t");
  if (token) {
    await claimMatch(token);
    window.history.replaceState(null, "", location.pathname); // 개인 링크가 주소에 남지 않게
  }
  return loadAfter(id);
}

/** 픽업이 끝난 뒤: 함께 뛴 세 명을 칭찬하면 그날 기록이 열린다. 그냥 두어도 하루가 지나면 열린다. */
export function MatchAfter({ id }: { id: string }) {
  const [data, setData] = useState<AfterMatch | { error: string; login: boolean } | null>(null);
  const [past, setPast] = useState<PastMatch[]>([]);
  /** 아직 열지 않은 기록이 있다. 매니저가 적지 않은 픽업에는 없다 */
  const [opens, setOpens] = useState(false);
  const [next, setNext] = useState<Match | null>(null);
  const [step, setStep] = useState<"praise" | "day">("day");
  const [praised, setPraised] = useState<Praised>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { toast, say } = useToast();

  const show = useCallback(async (after: AfterMatch) => {
    const list = (await loadProfile().catch((e: unknown) => console.error("내 기록 불러오기 실패:", e)))?.past ?? [];
    setPast(list);
    setOpens(!after.vote && !!list.find((m) => m.id === after.match.id)?.day);
    setPraised(praisedOf(after));
    setStep(!after.closed && !after.vote && crewOf(after) ? "praise" : "day");
    setData(after);
  }, []);
  useEffect(() => {
    loadResult(id)
      .then(show)
      .then(() => loadMatches().then((l) => setNext(l.find((m) => !m.joined && m.left > 0) ?? null)).catch(() => {}))
      .catch(async (e: unknown) => {
        console.error("끝난 매치 불러오기 실패:", e);
        const login = await loadLogin().catch(() => null);
        setData({ error: e instanceof Error ? e.message : "failed", login: !!login?.ready && !login.on });
      });
  }, [id, show]);

  if (data === null) return <StepPage back="/"><Loading /></StepPage>;
  if ("error" in data) {
    const code = data.error in NOTICES ? data.error : data.error.includes("uuid") ? "link_not_found" : null;
    const first = data.login && code === "not_attended";
    const [title, text] = first ? LOGIN_FIRST : code ? NOTICES[code] : ["", ""];
    return (
      <StepPage back="/">
        {code ? (
          <Notice title={title} text={text}>
            {(first || code === "login_required") && (
              <Link href={loginUrl(location.pathname + location.search)} className={cta}>
                로그인
              </Link>
            )}
            <Link href="/" className={ctaGray}>
              픽업 보기
            </Link>
          </Notice>
        ) : (
          <Failed />
        )}
      </StepPage>
    );
  }

  const crew = crewOf(data);
  const go = (to: typeof step) => {
    setStep(to);
    setError("");
    scrollTo(0, 0);
  };
  const send = async () => {
    setBusy(true);
    try {
      const praises: Record<string, PraiseKey[]> = {};
      for (const [key, d] of Object.entries(praised)) if (d) praises[d.id] = [key as PraiseKey];
      await sendPraises(id, praises);
      setData({ ...data, vote: { praises } });
      setOpens(false); // 이제 열렸다. 다시 들어오면 고치는 것이다
      go("day");
    } catch (e) {
      console.error("칭찬 보내기 실패:", e);
      setError(errorText(e));
      say(errorText(e));
      if (e instanceof Error && e.message === "vote_closed") await loadAfter(id).then(show).catch(() => {}); // 하루가 지나서 기록이 열렸다
    } finally {
      setBusy(false);
    }
  };

  if (step === "praise" && crew)
    return (
      <>
        <PraiseBoard
          {...crew}
          value={praised}
          opens={opens}
          busy={busy}
          error={error}
          onChange={(v) => {
            setPraised(v);
            setError("");
          }}
          onSend={send}
          onBack={
            data.vote
              ? () => {
                  setPraised(praisedOf(data)); // 고치다 만 것은 버린다
                  go("day");
                }
              : undefined
          }
        />
        {toast}
      </>
    );
  return (
    <>
      <DayPage data={data} past={past} next={next} onFix={!data.closed && crew ? () => go("praise") : undefined} />
      {toast}
    </>
  );
}
