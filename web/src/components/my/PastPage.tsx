"use client";

import { bySeason, shortDay, timesText, type PastMatch } from "@/lib/match";
import { one, winText } from "@/lib/my";
import { Failed, ListRow, Loading, Notice, StepPage } from "../MatchUi";
import { useMine } from "./useMine";

/** 지난 픽업. 시즌마다 모아서 최근 것부터, 누르면 그날의 결과가 나온다. */
export function PastPage() {
  const mine = useMine("/profile/seasons");
  if (mine === null || mine === "failed") return <StepPage back="/profile">{mine ? <Failed /> : <Loading />}</StepPage>;
  const seasons = bySeason(mine.profile?.past ?? []);
  return (
    <StepPage back="/profile">
      {seasons.length ? (
        <>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">지난 픽업</h1>
          {seasons.map((s) => (
            <section key={s.name} className="mt-8">
              <p className="text-[15px] font-semibold text-[#B4531D]">{s.name}</p>
              <h2 className="mb-2 text-[22px] leading-snug font-bold tracking-[-0.7px]">{timesText(s.past.length)} 뛰었어요</h2>
              {s.past.map((m) => (
                <PastRow key={m.id} match={m} />
              ))}
            </section>
          ))}
        </>
      ) : (
        <Notice title="아직 뛴 픽업이 없어요" text="첫 픽업이 끝나면 여기에 쌓여요" />
      )}
    </StepPage>
  );
}

function PastRow({ match: m }: { match: PastMatch }) {
  const words = Object.values(m.praises).reduce((a, n) => a + n, 0);
  return (
    <ListRow
      href={`/match/${m.id}/after`}
      title={shortDay(m.starts_at)}
      badge={m.mvp ? "원픽" : undefined}
      hot={m.mvp}
      name={m.place}
      strong={m.day ? `평점 ${one(m.day.rating)}` : m.wins + m.losses ? `${m.wins}승 ${m.losses}패` : undefined}
      text={[m.day && `${m.day.points}점`, m.day && winText(m.day), words > 0 && `칭찬 ${words}개`].filter(Boolean).join(", ")}
    />
  );
}
