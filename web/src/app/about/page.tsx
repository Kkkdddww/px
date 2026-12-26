import type { Metadata } from "next";
import Link from "next/link";
import { BrandRing } from "@/components/BrandRing";
import { CardCta } from "@/components/CardCta";
import { MiniCard, PlayerCard } from "@/components/PlayerCard";
import { EXAMPLE_CARDS, LEVEL_INFO, LEVELS } from "@/lib/card";

const title = "탭인 소개 · 처음 보는 사이도 같이 뛰는 농구";
const description = "농구하고 싶은데 사람 모으기가 어려웠나요? 탭인은 농구하는 사람을 한곳에 모으고 있어요.";
const image = { url: "/brand/about.png", width: 1200, height: 630, alt: "들어와요, 한 자리 비었어요" };

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "/about", siteName: "탭인", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

const wrap = "mx-auto w-full max-w-[1080px] px-6";
const h2 = "text-[32px] leading-[1.32] font-extrabold tracking-[-1px] sm:text-[48px]";
const body = "text-[17px] leading-relaxed font-medium sm:text-[19px]";

export default function Page() {
  return (
    <main className="overflow-x-clip bg-white text-t1">
      {/* 첫 장면 */}
      <section className="bg-brand">
        <header className={`${wrap} flex items-center justify-between pt-[max(18px,env(safe-area-inset-top))]`}>
          <Link href="/" aria-label="탭인 첫 화면" className="text-[24px] font-extrabold tracking-[-0.6px]">
            tap<span className="text-white">in</span>
          </Link>
          <Link href="/map" className="-mr-2 p-2 text-[15px] font-bold">
            농구인 지도
          </Link>
        </header>
        <div className={`${wrap} grid items-center gap-2 pt-10 pb-12 md:grid-cols-[1fr_1.05fr] md:pt-4 md:pb-10`}>
          <div>
            <h1 className="text-[46px] leading-[1.2] font-extrabold tracking-[-2px] sm:text-[68px]">
              들어와요,
              <br />
              한 자리
              <br className="hidden md:block" /> 비었어요
            </h1>
            <p className={`${body} mt-4 font-bold`}>처음 보는 사이도 같이 뛰는 농구, 탭인</p>
            <CardCta className="mt-7 bg-t1 text-white" />
          </div>
          <BrandRing className="mx-auto w-full max-w-[460px] md:max-w-none" />
        </div>
      </section>

      {/* 왜 만들었나 */}
      <section className={`${wrap} grid gap-12 py-24 md:grid-cols-2 md:items-center md:py-36`}>
        <div>
          <h2 className={h2}>
            농구는 좋은데
            <br />
            열 명 모으기가
            <br />
            제일 어려워요
          </h2>
          <p className={`${body} mt-5 text-t2`}>
            단톡방에 물어보면 늘 서너 명이에요. 혼자 코트에 가면 끼워 달라는 말이 잘 안 나오고요. 뛰고 싶은 사람은 많은데, 서로 어디 있는지 모를 뿐이에요.
          </p>
        </div>
        <div className="mx-auto w-full max-w-[400px] rounded-[28px] bg-bg p-5 text-[16px] font-medium" role="img" aria-label="단톡방 예시. 토요일에 농구할 사람을 찾지만 세 명만 모인 대화">
          <Bubble me>토요일에 농구할 사람?</Bubble>
          <Bubble name="준호">저요</Bubble>
          <Bubble name="현우">나도 갈래. 몇 명이야?</Bubble>
          <Bubble me>아직 셋</Bubble>
          <Bubble name="현우">일곱 명 언제 모아…</Bubble>
        </div>
      </section>

      {/* 지금 되는 것 */}
      <section className="bg-bg py-24 md:py-32">
        <div className={wrap}>
          <h2 className={h2}>
            그래서 농구하는 사람부터
            <br />
            모으고 있어요
          </h2>

          <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-2 md:items-center md:gap-16">
            <div className="flex items-center justify-center" aria-hidden>
              <div className="w-[44%] max-w-[230px] -rotate-6">
                <PlayerCard card={EXAMPLE_CARDS[0]} />
              </div>
              <div className="-ml-6 w-[50%] max-w-[260px] rotate-3">
                <PlayerCard card={EXAMPLE_CARDS[1]} />
              </div>
            </div>
            <Point title="1분이면 내 카드가 나와요" note="그림 속 카드는 예시예요">
              포지션을 고르고 능력치 15점을 나눠요. 누구나 똑같이 15점이라, 누가 더 센지가 아니라 어떤 농구를 하는지가 보여요.
            </Point>
          </div>

          <div className="mt-20 grid gap-10 md:mt-28 md:grid-cols-2 md:items-center md:gap-16">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[460px] overflow-hidden rounded-[28px] bg-[#E3E9EC] md:order-2" aria-hidden>
              <Dot x={30} y={34} size={64} label="성북구" />
              <Dot x={56} y={48} size={96} label="동대문구" dark />
              <Dot x={80} y={30} size={56} label="중랑구" />
              <Dot x={22} y={74} size={48} label="중구" />
              <Dot x={78} y={76} size={72} label="광진구" />
            </div>
            <Point title="우리 동네 농구인이 보여요" note="그림 속 동그라미 크기는 예시예요">
              동네마다 몇 명이 있는지 지도로 봐요. 휴대폰 위치는 쓰지 않고, 직접 고른 구만 표시해요.
              <Link href="/map" className="mt-4 block w-fit font-bold text-t1 underline underline-offset-4">
                지도 보러 가기
              </Link>
            </Point>
          </div>
        </div>
      </section>

      {/* 앞으로: 매치 */}
      <section className="bg-t1 py-24 text-white md:py-32">
        <div className={`${wrap} grid gap-14 md:grid-cols-[1fr_1fr] md:items-center`}>
          <div>
            <p className="inline-flex h-9 items-center rounded-full bg-white/12 px-4 text-[15px] font-bold">준비하고 있어요</p>
            <h2 className={`${h2} mt-5`}>
              다음은
              <br />
              혼자 가도 되는
              <br />
              농구 매치예요
            </h2>
            <p className={`${body} mt-5 text-t4`}>
              사람이 모이면 탭인이 코트를 잡고 매치를 열 거예요. 팀이 없어도, 아는 사람이 없어도 시간 맞춰 오기만 하면 되게요.
            </p>
            <Link href="/match" className="mt-7 inline-flex h-14 items-center rounded-2xl bg-white px-8 text-[17px] font-bold text-t1">
              언제 뛸지 고르기
            </Link>
          </div>
          <dl className="grid gap-3">
            <Rule title="혼자 와도 팀이 있어요">15명이 와서 세 팀으로 나눠요. 두 팀이 뛰고 한 팀은 쉬어요.</Rule>
            <Rule title="쉬는 팀이 기록해요">득점을 다른 팀이 세어 주니까 더 믿을 수 있어요. 기록은 내 카드에 쌓여요.</Rule>
            <div className="rounded-[22px] bg-white/8 p-6">
              <dt className="text-[20px] font-extrabold tracking-[-0.4px]">수준이 맞는 사람끼리 뛰어요</dt>
              <dd className="mt-3 flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <span key={l} className="rounded-full bg-white/12 px-3.5 py-1.5 text-[15px] font-bold">
                    {LEVEL_INFO[l].label}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 이름 뜻 */}
      <section className={`${wrap} py-24 text-center md:py-36`}>
        <h2 className="text-[54px] leading-none font-extrabold tracking-[-2.5px] sm:text-[96px]">
          tap<span className="text-brand">in</span>
        </h2>
        <p className="mx-auto mt-8 max-w-[560px] text-[22px] leading-[1.55] font-bold tracking-[-0.5px] sm:text-[26px]">
          농구에서 탭인은 튕겨 나온 공을 톡 쳐서 넣는 슛이에요
        </p>
        <p className={`${body} mx-auto mt-4 max-w-[520px] text-t2`}>
          한 번에 안 들어가도, 옆에 누가 있으면 들어가요. 탭인은 그 옆 사람을 찾아 주는 곳이 되려고 해요.
        </p>
      </section>

      {/* 자주 묻는 것 */}
      <section className="bg-bg py-24 md:py-32">
        <div className="mx-auto max-w-[720px] px-6">
          <h2 className={h2}>궁금한 게 있나요?</h2>
          <div className="mt-8 grid gap-3">
            <Ask q="농구를 못해도 되나요?">그럼요. 이제 막 시작한 사람을 위한 ‘입문 2부’도 있어요. 실력 말고 해 본 걸로 골라요.</Ask>
            <Ask q="돈을 내야 하나요?">카드 만들기와 지도는 무료예요. 나중에 매치가 열리면 코트 빌리는 값이 들어서 참가비가 있을 수 있어요.</Ask>
            <Ask q="앱을 깔아야 하나요?">아니요. 이 사이트에서 가입 없이 바로 만들어요.</Ask>
            <Ask q="내 카드는 누가 보나요?">내가 링크를 보낸 사람만 봐요. 공개하기를 켜야 첫 화면과 지도에 나와요. 언제든 끄거나 지울 수 있어요.</Ask>
            <Ask q="매치는 언제 열리나요?">아직 날짜를 정하지 않았어요. 매치 화면에서 뛰고 싶은 요일을 골라 주세요. 많이 모인 시간부터 열어요.</Ask>
          </div>
        </div>
      </section>

      {/* 마지막 */}
      <section className="bg-brand py-20 text-center md:py-28">
        <div className="mx-auto flex max-w-[360px] items-end justify-center gap-2.5 px-6" aria-hidden>
          <div className="flex-1">
            <MiniCard card={EXAMPLE_CARDS[2]} />
          </div>
          <div className="flex aspect-[106/142] flex-1 -translate-y-5 items-center justify-center rounded-[16px] bg-white text-[52px] font-extrabold text-brand">?</div>
          <div className="flex-1">
            <MiniCard card={EXAMPLE_CARDS[3]} />
          </div>
        </div>
        <h2 className={`${h2} mt-8 px-6`}>이제 한 자리 남았어요</h2>
        <CardCta className="mt-7 bg-t1 text-white" />
      </section>

      <footer className="flex flex-wrap justify-center gap-x-6 gap-y-2 px-6 pt-8 pb-[max(32px,env(safe-area-inset-bottom))] text-sm font-medium text-[#6B7684]">
        <Link href="/">첫 화면</Link>
        <Link href="/courts">코트 지도</Link>
        <Link href="/privacy">개인정보 처리방침</Link>
      </footer>
    </main>
  );
}

function Bubble({ me, name, children }: { me?: boolean; name?: string; children: React.ReactNode }) {
  return (
    <div className={`mt-3 flex flex-col first:mt-0 ${me ? "items-end" : "items-start"}`}>
      {name && <span className="mb-1 ml-1 text-[13px] font-bold text-[#6B7684]">{name}</span>}
      <p className={`max-w-[80%] rounded-[18px] px-4 py-2.5 ${me ? "bg-brand font-bold" : "bg-white"}`}>{children}</p>
    </div>
  );
}

function Point({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[25px] leading-[1.35] font-extrabold tracking-[-0.6px] sm:text-[32px]">{title}</h3>
      <div className={`${body} mt-3 text-t2`}>{children}</div>
      {note && <p className="mt-3 text-sm font-medium text-[#6B7684]">{note}</p>}
    </div>
  );
}

function Dot({ x, y, size, label, dark }: { x: number; y: number; size: number; label: string; dark?: boolean }) {
  return (
    <div className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}>
      <span className={`rounded-full ${dark ? "bg-t1" : "bg-brand"}`} style={{ width: size, height: size }} />
      <span className="mt-1 text-[14px] font-bold whitespace-nowrap">{label}</span>
    </div>
  );
}

function Rule({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[22px] bg-white/8 p-6">
      <dt className="text-[20px] font-extrabold tracking-[-0.4px]">{title}</dt>
      <dd className="mt-1.5 text-[16px] leading-relaxed font-medium text-t4">{children}</dd>
    </div>
  );
}

function Ask({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-[20px] bg-white px-5">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-bold [&::-webkit-details-marker]:hidden">
        {q}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B95A1" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 transition-transform group-open:rotate-180">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </summary>
      <p className="pb-5 text-[16px] leading-relaxed font-medium text-t2">{children}</p>
    </details>
  );
}
