import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, DocPage } from "@/components/DocPage";
import { MIN_AGE } from "@/lib/match";
import { COUPON, COUPON_RULE } from "@/lib/early";

export const metadata: Metadata = { alternates: { canonical: "/faq" }, title: "자주 묻는 질문 | 탭인", description: "혼자 가도 되는지, 참가비는 어떻게 내는지, 취소하면 어떻게 되는지 모았어요." };

const link = "font-bold text-t1 underline underline-offset-4";

const FAQ: [string, [string, React.ReactNode][]][] = [
  [
    "신청하기 전에",
    [
      ["혼자 가도 되나요?", "네. 온 사람을 비슷한 인원으로 나눠서 팀을 만들어요. 친구와 함께라면 각자 신청해 주세요."],
      ["농구를 못해도 되나요?", "그럼요. 픽업게임마다 수준이 적혀 있어요. ‘누구나’나 ‘루키’ 픽업게임을 골라 주세요."],
      ["몇 명이 뛰나요?", "5대5로 뛰어요. 18명이 오면 여섯 명씩 세 팀으로 나눠 돌아가며 뛰어요. 팀마다 5분에 한 명씩 번갈아 쉬어서, 2시간이면 모두 똑같이 50분쯤 뛰어요. 3대3 픽업게임은 12명이 세 명씩 네 팀으로 나눠 7분씩 뛰고, 2시간이면 42분쯤 뛰어요. 정원은 픽업게임마다 적혀 있어요."],
      ["누구나 신청할 수 있나요?", `만 ${MIN_AGE}세부터 신청할 수 있어요. 만 19세가 안 되면 보호자 허락을 받고 신청해 주세요.`],
      ["앱을 깔아야 하나요?", "아니요. 가입 없이 이 사이트에서 바로 신청해요."],
      ["열린 픽업게임이 안 보여요", "1월에는 알림 신청을 받고, 2월에 테스트 픽업게임을 열고, 3월에 정식으로 열어요. 날짜와 체육관이 정해지면 첫 화면에 올라와요. 알림을 켜 두면 문자로 알려 드려요."],
    ],
  ],
  [
    "참가비",
    [
      ["참가비는 왜 있나요?", "체육관을 빌리고, 진행과 기록을 맡는 매니저를 두는 데 써요. 금액은 픽업게임마다 적혀 있어요."],
      ["어떻게 내나요?", "신청하면 보낼 계좌가 나와요. 그날 밤 12시까지 보내 주세요. 밤 9시가 넘어서 신청했다면 다음 날 낮 12시까지예요."],
      ["돈을 보냈는데 아직 확인 중이래요", "운영자가 직접 확인해요. ‘보냈어요’를 눌렀다면 확인할 때까지 자리가 남아 있어요."],
      ["친구 초대 쿠폰은 어떻게 받나요?", `픽업 알림을 켜고 ‘친구 부르기’로 링크를 보내 주세요. 친구가 그 링크로 처음 등록하면 ${COUPON.amount} 쿠폰이 한 장 생겨요. ${COUPON_RULE} 쓸 수 있어요. 신청할 때 저절로 빠지고, 취소하면 다시 쓸 수 있어요. 돈으로 바꿔 드리지는 않고, 가짜 번호로 받은 쿠폰은 거둘 수 있어요.`],
      ["사람이 안 모이면요?", "픽업게임마다 열리는 인원이 적혀 있어요. 그만큼 안 모여서 픽업게임이 안 열리면 전액 돌려드려요."],
      [
        "취소하면 돌려받을 수 있나요?",
        <>
          픽업게임 2일 전까지는 전액 돌려드려요. 자세한 내용은{" "}
          <Link href="/refund" className={link}>
            환불 규칙
          </Link>
          에 있어요.
        </>,
      ],
    ],
  ],
  [
    "픽업게임 날과 그 뒤",
    [
      ["뭘 가져가면 되나요?", "실내에서 신을 깨끗한 농구화와 마실 물을 가져와 주세요. 체육관마다 다른 점은 픽업게임 화면에 적어 둬요."],
      ["평점은 어떻게 나오나요?", "매니저가 경기마다 득점과 굿플레이를 적어요. 여기에 팀 점수 차를 더해서 한 경기에 만든 점수를 구하고, 그날 평균만큼 만들면 8점이에요. 가장 높은 점수는 10점이에요. 늦게 오거나 먼저 가도 뛴 경기 수로 나누니까 손해 보지 않아요."],
      [
        "내 레벨은 언제 나오나요?",
        <>
          세 번 뛴 다음 날 나와요. 그 뒤에는 잘한 날이 쌓이면 승급전이 열리고, 올라갈지는 매니저가 정해요. 자세한 내용은{" "}
          <Link href="/level" className={link}>
            레벨 안내
          </Link>
          에 있어요.
        </>,
      ],
      ["원픽은 누가 정하나요?", "매니저가 경기를 다 보고 한 명을 정해요. 투표는 하지 않아요."],
      ["칭찬은 누가 남겼는지 보이나요?", "아니요. 받은 말과 개수만 보여요. 원픽 그림에는 칭찬한 사람의 팀 색만 남아요."],
      ["기록이 틀린 것 같아요", "픽업게임이 끝나고 하루 안에 결과 화면에서 ‘기록이 달라요’를 눌러 알려 주세요. 확인해서 고치면 평점과 레벨도 다시 계산돼요."],
      ["내 기록이 안 보여요", "로그인하지 않고 신청했다면, 신청했던 브라우저의 MY 탭에서 카카오로 로그인해 주세요. 뛴 기록이 함께 옮겨져요. 다른 휴대폰이라면 문자로 받은 결과 링크를 먼저 열고 로그인하면 돼요."],
    ],
  ],
];

export default function Page() {
  return (
    <DocPage title="자주 묻는 질문">
      {FAQ.map(([title, list]) => (
        <section key={title} className="mt-8">
          <h2 className="text-[15px] font-semibold text-[#6B7684]">{title}</h2>
          {list.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B95A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 transition-transform group-open:rotate-180">
                  <path d="M5 9l7 7 7-7" />
                </svg>
              </summary>
              <p className="pr-9 pb-4 text-[16px] leading-relaxed font-medium text-t2">{a}</p>
            </details>
          ))}
        </section>
      ))}
      <p className="mt-8 text-[16px] font-medium text-t2">
        더 궁금한 게 있다면: <ContactLine />
      </p>
    </DocPage>
  );
}
