import type { Metadata } from "next";
import { ContactLine, DocPage, Part } from "@/components/DocPage";
import { Row, Rows } from "@/components/MatchUi";

export const metadata: Metadata = { alternates: { canonical: "/refund" }, title: "환불 규칙 | 탭인", description: "픽업게임 2일 전까지 취소하면 참가비를 전액 돌려드려요." };

export default function Page() {
  return (
    <DocPage title="환불 규칙" lead="픽업게임 2일 전까지 취소하면 전액 돌려드려요.">
      <div className="mt-6">
        <Rows>
          <Row label="픽업게임 2일 전까지 취소">전액 환불</Row>
          <Row label="그 뒤에 취소">어려울 수 있어요</Row>
          <Row label="픽업게임이 안 열리면">전액 환불</Row>
        </Rows>
      </div>
      <Part title="2일 전은 이렇게 세요">
        <li>픽업게임 시작 시각에서 48시간을 빼요</li>
        <li>토요일 저녁 6시 픽업게임이라면 목요일 저녁 6시까지예요</li>
      </Part>
      <Part title="취소하는 방법">
        <li>픽업게임 화면에서 ‘신청 취소’를 눌러요</li>
        <li>돈을 보냈다면 돌려받을 계좌를 문자로 여쭤보고 보내 드려요</li>
        <li>아직 돈을 보내지 않았다면 자리만 비워지고 끝나요</li>
      </Part>
      <Part title="왜 2일 전까지인가요">
        <li>체육관을 미리 빌리고, 빈자리에 올 사람을 다시 찾아야 해서예요</li>
        <li>늦었더라도 먼저 취소를 눌러 주세요. 확인하고 문자로 알려 드려요</li>
      </Part>
      <Part title="문의">
        <li>
          <ContactLine />
        </li>
      </Part>
    </DocPage>
  );
}
