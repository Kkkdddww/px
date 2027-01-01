import type { Metadata } from "next";
import localFont from "next/font/local";
import Image, { getImageProps, type StaticImageData } from "next/image";
import Link from "next/link";
import { BackLink, cta } from "@/components/MatchUi";
import { SiteFooter } from "@/components/SiteFooter";
import { TapinMark } from "@/components/TapinMark";
import banners from "../../../public/brand/banners.jpg";
import board from "../../../public/brand/board.jpg";
import boardPhone from "../../../public/brand/board-phone.jpg";
import layup from "../../../public/brand/layup.jpg";
import legacy from "../../../public/brand/legacy.webp";
import my from "../../../public/brand/my.png";

const title = "탭인 소개 | 농구 픽업게임을 더 편하게";
const description = "탭인이 체육관을 빌리고 사람을 모아요. 한 자리만 신청하고 오세요.";
const image = { url: "/brand/share.jpg", width: 1200, height: 630, alt: "ONE GAME. YOUR LEGACY. 탭인" };

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title,
  description,
  openGraph: { title, description, url: "/about", siteName: "탭인", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

// 영어 제목에만 쓰는 우리 글꼴. 대문자와 숫자만 있다
const tapin = localFont({ src: "../fonts/tapin-font.ttf", display: "swap" });

const h2 = "text-[24px] leading-[1.35] font-bold tracking-[-0.9px] md:text-[28px]";
const body = "mt-2.5 text-pretty text-[17px] leading-relaxed font-medium text-t2";
const bleed = "-mx-5 md:mx-0 md:rounded-[14px]";

export default function Page() {
  return (
    <main className="mx-auto max-w-[760px] bg-white px-5 pb-10 text-t1 md:pt-5">
      <Hero />

      <section className="py-16 md:py-20">
        <h1 className={h2}>
          한 자리로 시작해,
          <br />한 시즌이 돼요
        </h1>
        <p className={body}>픽업은 좋은데 찾고 신청하는 게 번거로워요. 게시판을 뒤지고, 문자를 보내고, 답장을 기다려요. 탭인은 필요한 걸 한 화면에 모아서, 한 자리만 신청하고 오면 되게 해요.</p>
      </section>

      <div className="space-y-14 md:space-y-20">
        <Scene word="PLAY." title="한 자리만 신청하고 와요" picture={<Photo image={layup} className="object-[50%_12%]" />}>
          시간, 체육관, 수준, 참가비를 보고 고르면 돼요. 혼자 와도 온 사람을 비슷한 인원으로 나눠 팀을 만들어요. 사람이 모자라 안 열리면 참가비는 전액 돌려드려요.
        </Scene>
        <Scene word="RECORD." title="뛴 만큼 기록이 남아요" picture={<MyScreen />} flip>
          뛸 때마다 득점과 평점이 남아요. 픽업게임이 끝나면 매니저가 오늘의 원픽을 정하고, 같이 뛴 사람들이 칭찬을 남겨 줘요.
        </Scene>
        <Scene word="EVOLVE." title="세 번 뛰면 내 레벨이 나와요" picture={<Photo image={banners} className="origin-[54%_18%] scale-[1.45] object-[54%_50%] md:scale-[1.15]" />}>
          레벨은 체육관 천장에 거는 배너 모양이에요. 잘 뛴 날이 쌓이면 한 단계 위 배너로 바뀌어요.
        </Scene>
      </div>

      <section className="py-16 md:py-24">
        <TapinMark width={124} />
        <h2 className={`${h2} mt-5`}>
          농구에서 탭인은
          <br />
          튕겨 나온 공을 톡 쳐서 넣는 슛이에요
        </h2>
        <p className={body}>한 번에 안 들어가도, 옆에 누가 있으면 들어가요. 탭인은 그 옆 사람을 찾아 주는 곳이에요.</p>
      </section>

      <Board />

      <section className={`${bleed} mt-16 bg-t1 px-5 py-14 text-white md:mt-24 md:px-10 md:py-16`}>
        <p lang="en" className={`${tapin.className} leading-[0.95] tracking-normal max-md:text-[13vw] md:text-[72px]`}>
          GOT NEXT?
          <br />
          TAP <span className="text-brand">IN</span>
        </p>
        <p className="mt-4 text-[17px] font-medium text-white/75">다음 판 뛸 사람, 탭인으로 오세요</p>
        <div className="mt-8">
          <Link href="/" className={cta}>
            픽업게임 보기
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

/** 첫 화면. 폰은 글자 아래에 사람, 넓은 화면은 글자 옆에 사람. 글자 크기는 화면 폭에 맞춘다 */
function Hero() {
  return (
    <div className={`relative aspect-[390/600] overflow-hidden bg-brand md:aspect-auto md:h-[500px] ${bleed}`}>
      <Image src={legacy} alt="탭인 1번 유니폼을 입고 농구공을 든 선수의 뒷모습" preload sizes="(min-width: 768px) 420px, 100vw" className="absolute top-[28%] right-0 w-full max-w-none md:top-7 md:w-[420px]" />
      <div className="absolute inset-x-5 top-[max(10px,env(safe-area-inset-top))] flex items-center gap-1 md:inset-x-8 md:top-4">
        <BackLink href="/" />
        <Link href="/" aria-label="탭인 첫 화면" className="flex h-11 items-center">
          <TapinMark width={88} accent="#fff" />
        </Link>
      </div>
      <p lang="en" className={`${tapin.className} absolute top-[13.5%] left-5 tracking-normal md:inset-y-auto md:top-[92px] md:left-10 md:text-[76px] md:leading-[0.92]`}>
        <span className="block leading-none whitespace-nowrap max-md:text-[calc((100vw-40px)/5.62)] md:leading-[0.92]">
          ONE <br className="max-md:hidden" />
          GAME.
        </span>
        <span className="block leading-none whitespace-nowrap max-md:text-[calc((100vw-40px)/7.32)] md:leading-[0.92]">
          YOUR <br className="max-md:hidden" />
          LEGACY.
        </span>
      </p>
    </div>
  );
}

function Scene({ word, title, picture, flip, children }: { word: string; title: string; picture: React.ReactNode; flip?: boolean; children: React.ReactNode }) {
  return (
    <section className="md:grid md:grid-cols-2 md:items-center md:gap-10">
      <div className={`relative h-[300px] overflow-hidden rounded-[14px] md:h-[340px] ${flip ? "md:order-2" : ""}`}>{picture}</div>
      <div className="mt-6 md:mt-0">
        <p lang="en" className={`${tapin.className} text-[40px] leading-none tracking-normal`}>
          {word}
        </p>
        <h2 className="mt-2 text-[20px] leading-snug font-bold tracking-[-0.6px] md:text-[24px]">{title}</h2>
        <p className={body}>{children}</p>
      </div>
    </section>
  );
}

const Photo = ({ image, className }: { image: StaticImageData; className: string }) => (
  <Image src={image} alt="" fill placeholder="blur" sizes="(min-width: 768px) 360px, 100vw" className={`object-cover ${className}`} />
);

const MyScreen = () => (
  <div className="flex h-full flex-col items-center bg-brand pt-4">
    <p className="text-[13px] font-medium">화면 속 이름과 숫자는 예시예요</p>
    <div className="mt-3 w-[230px] shrink-0 overflow-hidden rounded-t-[32px] border-x-[7px] border-t-[7px] border-t1 bg-white">
      <Image src={my} alt="픽업, 득점, 평점, 레벨이 보이는 MY 화면" sizes="230px" className="w-full" />
    </div>
  </div>
);

/** 브랜드 보드. 폰에서는 세로로 다시 짠 판을 보여 준다 */
function Board() {
  const alt = "탭인 브랜드 보드. 주황 한 칸이 톡 들어온 T 모양 상징, 로고, 세 가지 슬로건, 색과 글자";
  const { srcSet } = getImageProps({ src: board, alt, sizes: "760px" }).props;
  const { props } = getImageProps({ src: boardPhone, alt, sizes: "100vw" });
  return (
    <section>
      <h2 className={h2}>탭인을 한 장에 담았어요</h2>
      <p className={body}>모인 사람들 옆에 주황 한 칸이 톡 들어온 모양이 탭인의 상징이에요. 합치면 T가 돼요.</p>
      <picture className={`mt-6 block overflow-hidden ${bleed}`}>
        <source media="(min-width: 768px)" srcSet={srcSet} sizes="760px" width={board.width} height={board.height} />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt는 props에 들어 있다 */}
        <img {...props} className="h-auto w-full" />
      </picture>
    </section>
  );
}
