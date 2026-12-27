// 카드 공유 미리보기 이미지 1200×630. /og/card/home은 카드 만들기 화면용.
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import {
  cardTheme,
  cardTitle,
  EXAMPLE_CARDS,
  levelText,
  POSITION_LABEL,
  serialText,
} from "@/lib/card";
import { loadCard } from "@/lib/cards";
import { OgRadar, ogFonts } from "@/lib/ogCard";
import { TapinMark } from "@/components/TapinMark";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const card = slug === "home" ? null : await loadCard(slug).catch(() => null);

  const t = cardTheme(card ?? { ...EXAMPLE_CARDS[0], stats: [5, 3, 3, 2, 2], white: false });
  const [cx, cy, r] = [840, 325, 190];
  const serial = card ? serialText(card) : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: t.bg, color: t.ink, fontFamily: "Paperlogy", fontWeight: 800 }}>
        <OgRadar card={card} theme={t} width={1200} height={630} cx={cx} cy={cy} r={r}>
          <circle cx={cx} cy={cy - 10} r="292" fill="none" stroke={t.ink} strokeOpacity=".15" strokeWidth="4" />
        </OgRadar>
        {!card && (
          <div style={{ position: "absolute", left: cx - 100, top: cy - 120, width: 200, display: "flex", justifyContent: "center", fontSize: 190, lineHeight: 1.2, color: "#fff" }}>?</div>
        )}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 0 60px 72px", width: 600 }}>
          {card ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 108, lineHeight: 1, letterSpacing: -3 }}>{card.position}</div>
              <div style={{ display: "flex", fontSize: 34, marginTop: 14 }}>
                {POSITION_LABEL[card.position]} · {card.height}cm
              </div>
              {serial && <div style={{ display: "flex", fontSize: 28, marginTop: 8, color: t.serial }}>{serial}</div>}
            </div>
          ) : (
            <TapinMark width={150} color={t.ink} mono />
          )}
          {card ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 34 }}>
                {levelText(card)} · {cardTitle(card)}
              </div>
              <div style={{ display: "flex", fontSize: card.name.length > 5 ? 72 : card.name.length > 3 ? 104 : 136, letterSpacing: -4, lineHeight: 1.15 }}>
                {card.name}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", fontSize: 62, letterSpacing: -2, lineHeight: 1.3 }}>
              <div style={{ display: "flex" }}>농구하면</div>
              <div style={{ display: "flex" }}>카드 한 장은</div>
              <div style={{ display: "flex" }}>있어야죠</div>
              <div style={{ display: "flex", fontSize: 32, fontWeight: 500, letterSpacing: 0, marginTop: 16 }}>1분이면 만들어요</div>
            </div>
          )}
        </div>
        {card && <div style={{ position: "absolute", right: 56, top: 44, display: "flex" }}><TapinMark width={136} color={t.ink} mono /></div>}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: await ogFonts(),
      headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
    },
  );
}
