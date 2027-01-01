import type { Metadata } from "next";
import Link from "next/link";
import { MIN_AGE } from "@/lib/match";
import { ContactLine, DocPage, Part } from "@/components/DocPage";

export const metadata: Metadata = { alternates: { canonical: "/terms" }, title: "이용약관 | 탭인" };

const link = "font-bold text-t1 underline underline-offset-2";

export default function Page() {
  return (
    <DocPage title="이용약관" lead="아직 초안이에요. 첫 픽업게임을 열기 전에 확정하고 날짜를 적을게요.">
      <Part title="1. 탭인이 하는 일">
        <li>체육관을 빌려 농구 픽업게임을 열고, 신청을 받아 팀을 나눠요</li>
        <li>매니저가 진행하면서 경기를 기록해요. 뛴 기록과 평점, 같이 뛴 사람들의 칭찬을 MY 탭에 남겨요</li>
      </Part>
      <Part title="2. 신청할 수 있는 사람">
        <li>픽업게임은 만 {MIN_AGE}세부터 신청할 수 있어요</li>
        <li>만 19세가 안 되면 부모님 같은 보호자의 허락을 받고 신청해 주세요. 허락 없이 신청했다면 보호자나 본인이 취소할 수 있어요</li>
        <li>본인 이름과 전화번호로 신청해 주세요. 다른 사람의 정보로 신청하면 취소될 수 있어요</li>
      </Part>
      <Part title="3. 신청과 참가비">
        <li>신청하면 자리를 잠시 맡아 두고, 안내한 시각까지 참가비가 들어오면 확정돼요</li>
        <li>시간이 지나도 참가비가 들어오지 않으면 자리가 다른 사람에게 넘어가요</li>
        <li>참가비와 정원, 픽업게임이 열리는 인원은 픽업게임마다 적혀 있어요</li>
      </Part>
      <Part title="4. 취소와 환불">
        <li>
          픽업게임 2일 전까지 취소하면 전액 돌려드려요. 나머지는{" "}
          <Link href="/refund" className={link}>
            환불 규칙
          </Link>
          을 따라요
        </li>
      </Part>
      <Part title="5. 픽업게임이 바뀌거나 안 열릴 때">
        <li>사람이 모자라거나 체육관을 쓸 수 없으면 픽업게임을 열지 못할 수 있어요. 문자로 알리고 전액 돌려드려요</li>
        <li>날짜나 장소가 바뀌면 미리 알려 드려요. 바뀐 조건으로 오기 어렵다면 전액 돌려드려요</li>
      </Part>
      <Part title="6. 픽업게임에서 지켜 주세요">
        <li>폭력, 욕설, 차별, 성희롱은 안 돼요. 진행하는 사람이 픽업게임을 멈추거나 내보낼 수 있고, 다음 신청을 받지 않을 수 있어요</li>
        <li>술을 마시고 뛰지 말아 주세요</li>
        <li>체육관 규칙을 지키고, 시설을 망가뜨렸다면 망가뜨린 사람이 책임져요</li>
      </Part>
      <Part title="7. 다쳤을 때">
        <li>몸이 안 좋으면 뛰지 말아 주세요. 다쳤다면 바로 진행하는 사람에게 알려 주세요</li>
        <li>탭인의 잘못으로 생긴 피해는 법에 따라 책임져요</li>
      </Part>
      <Part title="8. 기록과 레벨">
        <li>득점과 굿플레이는 매니저가 눈으로 보고 적어요. 평점은 그 기록으로 계산하고, 레벨과 원픽은 매니저가 정해요</li>
        <li>기록이 다르면 픽업게임이 끝나고 하루 안에 알려 주세요. 확인해서 고쳐 드려요</li>
        <li>칭찬은 실제로 같이 뛴 사람만 남길 수 있고, 누가 남겼는지는 보이지 않아요</li>
        <li>
          내 정보를 어떻게 쓰고 지우는지는{" "}
          <Link href="/privacy" className={link}>
            개인정보 처리방침
          </Link>
          에 있어요
        </li>
      </Part>
      <Part title="9. 약관이 바뀔 때">
        <li>바뀌기 전에 이 화면에서 먼저 알려 드려요. 이미 신청한 픽업게임은 신청할 때의 약관을 따라요</li>
      </Part>
      <Part title="문의">
        <li>
          <ContactLine />
        </li>
      </Part>
    </DocPage>
  );
}
