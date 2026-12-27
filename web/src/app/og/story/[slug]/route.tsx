// 인스타그램 스토리용 세로 이미지 1080×1920. 위아래 250px은 앱 버튼에 가려서 비워 둔다.
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { cardTheme, cardTitle, levelText, POSITION_LABEL, regionText, serialText } from "@/lib/card";
import { loadCard } from "@/lib/cards";
import { OgRadar, ogFonts } from "@/lib/ogCard";
import { TapinMark } from "@/components/TapinMark";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const card = await loadCard(slug).catch(() => null);
  if (!card) return new Response("not found", { status: 404 });

  const t = cardTheme(card);
  const serial = serialText(card);
  const nameSize = [230, 230, 230, 230, 196, 160, 136, 118, 104][Math.min(card.name.length, 8)];
  const at = (style: React.CSSProperties): React.CSSProperties => ({ position: "absolute", display: "flex", ...style });

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: t.bg, color: t.ink, fontFamily: "Paperlogy", fontWeight: 800 }}>
        <div style={at({ right: 40, bottom: 170, fontSize: card.jersey > 9 ? 620 : 700, lineHeight: 1, letterSpacing: -30, color: t.number, opacity: t.numberOpacity })}>
          {card.jersey}
        </div>
        <OgRadar card={card} theme={t} width={1080} height={1920} cx={540} cy={850} r={265}>
          <circle cx="540" cy="832" r="430" fill="none" stroke={t.ink} strokeOpacity=".16" strokeWidth="7" />
          <path d="M0 832H110M970 832H1080" stroke={t.ink} strokeOpacity=".16" strokeWidth="7" />
        </OgRadar>
        <div style={at({ left: 72, top: 236, fontSize: 176, lineHeight: 1, letterSpacing: -5 })}>{card.position}</div>
        <div style={at({ left: 76, top: 420, fontSize: 42 })}>
          {POSITION_LABEL[card.position]} · {card.height}cm
        </div>
        <div style={at({ right: 72, top: 262, flexDirection: "column", alignItems: "flex-end" })}>
          <TapinMark width={210} color={t.ink} mono />
          {serial && <div style={{ display: "flex", fontSize: 42, marginTop: 10, color: t.serial }}>{serial}</div>}
        </div>
        <div style={at({ left: 72, bottom: 266, flexDirection: "column" })}>
          <div style={{ display: "flex", fontSize: 44 }}>{regionText(card)}</div>
          <div style={{ display: "flex", fontSize: 44, marginTop: 4 }}>
            {levelText(card)} · {cardTitle(card)}
          </div>
          <div style={{ display: "flex", fontSize: nameSize, letterSpacing: -8, lineHeight: 1.12, marginLeft: -8 }}>{card.name}</div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 6 }}>gotapin.kr</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: await ogFonts(), headers: { "Cache-Control": "private, max-age=300" } },
  );
}
