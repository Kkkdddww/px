// 카톡·메신저 미리보기 이미지 1200×630. 화면 기준: docs/tapin-screens.md 7장.
// 상태가 계속 바뀌므로 요청마다 만든다. 카카오는 이미지 주소별로 캐시하므로 공유할 때 ?t=분 을 붙인다.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { liveStatus, loadCourt } from "@/lib/courts";
import { OG_BIG, STATE_INK, STATE_TINT, statusLine } from "@/lib/share";

// 한글 2,350자(KS X 1001)만 남긴 Paperlogy. 목록 밖 글자는 기본 글꼴로 나온다.
const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/og/Paperlogy-8ExtraBold-ksx.ttf")),
  readFile(join(process.cwd(), "assets/og/Paperlogy-5Medium-ksx.ttf")),
]);

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const court = await loadCourt(slug).catch(() => null);
  const [bold, medium] = await fonts;

  const now = new Date();
  const status = court ? liveStatus(court, now) : null;
  const state = status?.state ?? "unknown";
  const big = OG_BIG[state];
  const name = court?.name ?? "탭인";
  const line = court && status ? statusLine(court.live?.headcount ?? null, status) : "지금 코트에 몇 명 있는지 보기";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#F2F4F6",
          padding: "56px 72px",
          fontFamily: "Paperlogy",
        }}
      >
        <div style={{ display: "flex", fontSize: 44, fontWeight: 800, letterSpacing: -1.5, color: "#191F28" }}>
          tap<span style={{ color: "#F08A4B" }}>in</span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            flex: 1,
            margin: "24px 64px 40px",
            borderRadius: 48,
            background: STATE_TINT[state],
          }}
        >
          <div style={{ display: "flex", fontSize: 132, fontWeight: 800, letterSpacing: -5, color: STATE_INK[state] }}>
            {big}
          </div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 44, fontWeight: 800, letterSpacing: -1.2, color: "#191F28" }}>
            {name}
          </div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 34, fontWeight: 500, color: "#4E5968" }}>{line}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Paperlogy", data: bold, weight: 800, style: "normal" },
        { name: "Paperlogy", data: medium, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
    },
  );
}
