import type { Metadata } from "next";
import Link from "next/link";
import { MIN_AGE } from "@/lib/match";
import { ContactLine, DocPage, Part } from "@/components/DocPage";

export const metadata: Metadata = { alternates: { canonical: "/privacy" }, title: "개인정보 처리방침 | 탭인" };

export default function Page() {
  return (
    <DocPage title="개인정보 처리방침" lead="탭인이 어떤 정보를 왜 모으고, 언제 지우는지 적었어요.">

      <Part title="무엇을 모으나요">
        <li>농구 카드: 이름이나 별명, 등번호, 포지션, 키, 몸무게(카드에 보여 줄 때만), 사는 시군구, 농구한 기간, 수준, 능력치</li>
        <li>코트 지도: 내가 남긴 코트 인원과 갈 시간</li>
        <li>매치를 신청할 때: 이름과 전화번호</li>
        <li>사전등록할 때: 전화번호와 원하는 시간, 뛰러 갈 수 있는 지역. 친구 링크로 왔다면 누가 불렀는지</li>
        <li>매치에서 뛰면: 출석, 팀, 이기고 진 수, 같이 뛴 사람이 고른 가장 빛난 사람과 한마디, 운영자가 맞춘 레벨</li>
        <li>기기를 구분하는 임의 번호. 처음 저장할 때 자동으로 만들어져요</li>
        <li>카카오로 로그인하면: 카카오 회원번호와 닉네임, 처음에 고른 이름과 포지션, 레벨(건너뛸 수 있어요). 사전등록과 매치 신청은 로그인하지 않아도 돼요. 농구 카드 만들기와 MY는 로그인이 필요해요</li>
        <li>매치 신청이나 사전등록을 하지 않으면 실명과 전화번호는 받지 않아요. 이메일은 받지 않아요</li>
      </Part>
      <Part title="어디에 쓰나요">
        <li>카드를 만들어 보여 주고, 동네별 농구인 수를 지도에 표시해요</li>
        <li>매치 입금을 확인하고, 확정이나 취소, 환불을 문자와 전화로 알려 드려요</li>
        <li>사전등록한 사람에게 매치 소식을 문자로 보내고, 매치를 열 시간과 동네를 정해요. 친구를 부른 사람에게 쿠폰을 드려요</li>
        <li>로그인한 사람의 기록을 다른 휴대폰에서도 보여 줘요</li>
        <li>MY 탭에 뛴 기록을 보여 주고, 수준이 맞는 매치를 만들어요</li>
        <li>코트에 지금 몇 명 있는지 보여 줘요</li>
      </Part>
      <Part title="누가 볼 수 있나요">
        <li>카드는 링크를 받은 사람만 볼 수 있어요. 링크를 받은 사람이 다른 사람에게 다시 보낼 수도 있어요</li>
        <li>카드를 만들 때 ‘보여 주기’를 고르거나 ‘카드 공개하기’를 켜면 농구인 지도에서 누구나 볼 수 있어요. 언제든 끌 수 있어요</li>
        <li>전화번호는 운영자만 봐요. 이름은 같은 매치에서 뛴 사람이 투표할 때와 가장 빛난 사람 결과에서만 보여요</li>
        <li>누가 한마디를 남겼는지는 알려 주지 않아요. 내 시즌은 나만 봐요</li>
        <li>매치 화면에는 신청한 사람들의 레벨 비율만 이름 없이 나와요</li>
        <li>공개하지 않은 카드는 지도에서 동네 인원수로만 세요. 포지션도 보여 주지 않아요</li>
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
          에서 ‘카드 지우기’를 누르면 카드 정보를 바로 지워요
        </li>
        <li>
          로그인했다면{" "}
          <Link href="/profile" className="font-bold text-t1 underline underline-offset-2">
            MY 탭
          </Link>
          에서 탈퇴할 수 있어요. 카카오 회원번호와 닉네임, 처음에 고른 정보, 농구 카드, 코트 기록을 바로 지우고, 매치 신청 기록은 계정과의 연결을 끊어요
        </li>
        <li>
          사전등록은{" "}
          <Link href="/season" className="font-bold text-t1 underline underline-offset-2">
            사전등록 화면
          </Link>
          에서 ‘알림 그만 받기’를 누르거나 받은 문자에 ‘그만’이라고 답장하면 지워요
        </li>
        <li>매치 신청과 뛴 기록은 아래로 문의하면 지워 드려요. 법에 따라 보관해야 하는 결제 기록은 정해진 기간 동안 남겨요</li>
        <li>지우지 않으면 서비스를 끝낼 때까지 보관해요</li>
        <li>카드를 지워도 기기를 구분하는 임의 번호는 남아요. 이것도 지우고 싶으면 문의해 주세요</li>
        <li>카카오톡에 이미 보낸 미리보기 그림은 카카오톡에 남아 있을 수 있어요</li>
      </Part>
      <Part title="맡기는 곳">
        <li>Supabase: 데이터 저장</li>
        <li>Vercel: 웹사이트 운영</li>
        <li>카카오: 로그인, 지도 표시와 카카오톡 공유</li>
      </Part>
      <Part title="내 권리">
        <li>내 정보를 언제든 보고, 고치고, 지울 수 있어요. 동의하지 않으면 카드를 만들거나 매치를 신청할 수 없지만, 매치 목록과 지도는 볼 수 있어요</li>
        <li>만 14세가 안 되면 카드를 만들 수 없고, 만 {MIN_AGE}세가 안 되면 사전등록과 매치 신청을 할 수 없어요</li>
      </Part>
      <Part title="문의">
        <li>
          <ContactLine />
        </li>
      </Part>
    </DocPage>
  );
}
