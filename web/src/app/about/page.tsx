import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { BackLink, cta, PhotoTop } from "@/components/MatchUi";
import { SiteFooter } from "@/components/SiteFooter";
import hands from "../../../public/brand/hands.jpg";
import play from "../../../public/brand/play.jpg";
import season from "../../../public/brand/season.jpg";
import gym from "../../../public/brand/gym.jpg";

const title = "탭인 소개 | 혼자 와도 되는 농구 매치";
const description = "탭인이 체육관을 빌리고 사람을 모아요. 한 자리만 신청하고 오세요.";
const image = { url: "/brand/og.jpg", width: 1200, height: 630, alt: "한 자리로 시작해, 한 시즌이 돼요" };

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title,
  description,
  openGraph: { title, description, url: "/about", siteName: "탭인", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

const h2 = "text-[24px] leading-[1.35] font-bold tracking-[-0.9px] md:text-[28px]";
const body = "mt-2.5 text-pretty text-[17px] leading-relaxed font-medium text-t2";

export default function Page() {
  return (
    <main className="mx-auto max-w-[760px] bg-white px-5 pb-10 text-t1 md:pt-5">
      <PhotoTop
        image={play}
        className="h-[66dvh] min-h-[380px] md:h-[460px]"
        top={
          <div className="flex items-center gap-1">
            <BackLink href="/" />
            <Link href="/" aria-label="탭인 첫 화면" className="py-2 text-[22px] font-extrabold tracking-[-0.6px]">
              tap<span className="text-brand">in</span>
            </Link>
          </div>
        }
        title={
          <>
            한 자리로 시작해,
            <br />한 시즌이 돼요
          </>
        }
        text="혼자 와도 되는 5대5 농구 매치, 탭인"
      />

      <section className="py-16 md:py-20">
        <h2 className={h2}>
          농구는 좋은데
          <br />
          열 명 모으기가 제일 어려워요
        </h2>
        <p className={body}>단톡방에 물어보면 늘 서너 명이에요. 그래서 탭인이 체육관을 빌리고 사람을 모아요. 한 자리만 신청하고 오면 돼요.</p>
      </section>

      <div className="space-y-14 md:space-y-20">
        <Scene image={gym} title="날짜를 고르고 한 자리만 신청해요">
          매치마다 시간, 체육관, 수준, 참가비가 적혀 있어요. 사람이 모자라 매치가 안 열리면 참가비는 전액 돌려드려요.
        </Scene>
        <Scene image={season} title="혼자 와도 팀이 있어요" flip>
          온 사람을 비슷한 인원으로 나눠서 팀을 만들어요. 15명이면 세 팀이 돌아가며 뛰어요.
        </Scene>
        <Scene image={hands} title="뛸수록 내 시즌이 쌓여요">
          이긴 게임과 가장 빛난 순간이 남아요. 매치가 끝나면 같이 뛴 사람들이 한마디도 남겨 줘요.
        </Scene>
      </div>

      <section className="py-16 md:py-24">
        <p className="text-[34px] leading-none font-extrabold tracking-[-1.4px]" aria-hidden>
          tap<span className="text-brand">in</span>
        </p>
        <h2 className={`${h2} mt-5`}>
          농구에서 탭인은
          <br />
          튕겨 나온 공을 톡 쳐서 넣는 슛이에요
        </h2>
        <p className={body}>한 번에 안 들어가도, 옆에 누가 있으면 들어가요. 탭인은 그 옆 사람을 찾아 주는 곳이에요.</p>
      </section>

      <Link href="/" className={cta}>
        매치 보기
      </Link>
      <SiteFooter />
    </main>
  );
}

function Scene({ image, title, flip, children }: { image: StaticImageData; title: string; flip?: boolean; children: React.ReactNode }) {
  return (
    <section className="md:grid md:grid-cols-2 md:items-center md:gap-10">
      <div className={`relative h-[250px] overflow-hidden rounded-[14px] md:h-[280px] ${flip ? "md:order-2" : ""}`}>
        <Image src={image} alt="" fill placeholder="blur" sizes="(min-width: 768px) 360px, 100vw" className="object-cover" />
      </div>
      <div className="mt-5 md:mt-0">
        <h2 className="text-[20px] leading-snug font-bold tracking-[-0.6px] md:text-[24px]">{title}</h2>
        <p className={body}>{children}</p>
      </div>
    </section>
  );
}
