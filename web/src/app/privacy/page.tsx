import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/MapToggle";

export const metadata: Metadata = { title: "개인정보 처리방침 · 탭인" };

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function Page() {
  return (
    <main className="mx-auto min-h-dvh max-w-[640px] bg-white px-6 pt-[max(20px,env(safe-area-inset-top))] pb-16 text-[15px] leading-relaxed font-medium text-t2">
      <Logo />
      <h1 className="mt-8 text-[28px] font-extrabold tracking-[-0.8px] text-t1">개인정보 처리방침</h1>
      <p className="mt-2">탭인이 어떤 정보를 왜 모으고, 언제 지우는지 적었어요.</p>

      <Part title="무엇을 모으나요">
        <li>농구 카드: 이름이나 별명, 등번호, 포지션, 키, 몸무게(카드에 보여 줄 때만), 주로 뛰는 시군구, 농구한 기간, 수준, 능력치</li>
        <li>코트 지도: 내가 남긴 코트 인원과 갈 시간</li>
        <li>매치: ‘열리면 갈래요’를 누른 요일과 시간</li>
        <li>기기를 구분하는 임의 번호. 처음 저장할 때 자동으로 만들어져요</li>
        <li>실명, 전화번호, 이메일은 받지 않아요</li>
      </Part>
      <Part title="어디에 쓰나요">
        <li>카드를 만들어 보여 주고, 동네별 농구인 수를 지도에 표시해요</li>
        <li>매치를 언제 열지 정하고, 시간마다 몇 명 모였는지 보여 줘요</li>
        <li>코트에 지금 몇 명 있는지 보여 줘요</li>
      </Part>
      <Part title="누가 볼 수 있나요">
        <li>카드는 링크를 받은 사람만 볼 수 있어요. 링크를 받은 사람이 다른 사람에게 다시 보낼 수도 있어요</li>
        <li>‘카드 공개하기’를 켜면 첫 화면과 지도에서 누구나 볼 수 있어요. 언제든 끌 수 있어요</li>
        <li>매치에 줄을 서면 인원수에 들어가요. 카드를 공개했을 때만 그 매치 화면에 카드도 나와요</li>
        <li>지도에는 동네별 인원수만 나와요. 5명이 안 되는 동네는 포지션도 보여 주지 않아요</li>
      </Part>
      <Part title="위치 정보">
        <li>카드의 동네는 직접 고른 시군구예요. 휴대폰 위치를 쓰지 않아요</li>
        <li>코트에서 ‘탭인’을 누를 때만 휴대폰 위치로 코트와의 거리를 확인하고, 좌표는 저장하지 않아요</li>
      </Part>
      <Part title="언제 지우나요">
        <li>
          <Link href="/me" className="font-bold text-t1 underline underline-offset-2">
            내 카드
          </Link>
          에서 ‘카드 지우기’를 누르면 카드 정보와 매치 줄 서기 기록을 바로 지워요
        </li>
        <li>지우지 않으면 서비스를 끝낼 때까지 보관해요</li>
        <li>카드를 지워도 기기를 구분하는 임의 번호는 남아요. 이것도 지우고 싶으면 문의해 주세요</li>
        <li>카카오톡에 이미 보낸 미리보기 그림은 카카오톡에 남아 있을 수 있어요</li>
      </Part>
      <Part title="맡기는 곳">
        <li>Supabase: 데이터 저장</li>
        <li>Vercel: 웹사이트 운영</li>
        <li>카카오: 지도 표시와 카카오톡 공유</li>
      </Part>
      <Part title="내 권리">
        <li>내 정보를 언제든 보고, 고치고, 지울 수 있어요. 동의하지 않으면 카드를 만들 수 없지만 지도는 볼 수 있어요</li>
        <li>만 14세가 안 되면 카드를 만들 수 없어요</li>
      </Part>
      <Part title="문의">
        <li>
          {CONTACT ? (
            <a href={`mailto:${CONTACT}`} className="font-bold text-t1 underline underline-offset-2">
              {CONTACT}
            </a>
          ) : (
            "문의 주소를 준비하고 있어요"
          )}
        </li>
      </Part>
    </main>
  );
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 text-lg font-bold text-t1">{title}</h2>
      <ul className="grid list-disc gap-1.5 pl-5">{children}</ul>
    </section>
  );
}
