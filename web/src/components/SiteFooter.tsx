import Link from "next/link";

export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

/** 사업자등록을 하면 맨 아래에 이어서 적는다: 상호, 사업자등록번호, 통신판매업 신고번호, 주소, 전화번호, 호스팅(Vercel) */
export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-line pt-8 text-[15px] font-medium text-[#6B7684]">
      <p className="text-[17px] font-bold text-t2">한 자리로 시작해, 한 시즌이 돼요</p>
      <p className="mt-2">혼자 와도 되는 농구 매치, 탭인.</p>
      <p className="mt-1.5">made by 팀 탭인</p>
      <nav aria-label="도움말과 약관" className="mt-4 flex flex-wrap gap-x-5">
        <Item href="/about">탭인 소개</Item>
        <Item href="/level">레벨 안내</Item>
        <Item href="/faq">자주 묻는 질문</Item>
        <Item href="/refund">환불 규칙</Item>
        <Item href="/privacy" bold>
          개인정보 처리방침
        </Item>
        <Item href="/terms">이용약관</Item>
        {CONTACT && (
          <a href={`mailto:${CONTACT}`} className="flex h-11 items-center">
            문의
          </a>
        )}
      </nav>
      {CONTACT && <p className="mt-4 select-all">{CONTACT}</p>}
      <p className="mt-2 text-[14px]">© 2026 탭인. 대표 강동우, 김선욱</p>
    </footer>
  );
}

const Item = ({ href, bold, children }: { href: string; bold?: boolean; children: React.ReactNode }) => (
  <Link href={href} className={`flex h-11 items-center ${bold ? "font-bold text-t1" : ""}`}>
    {children}
  </Link>
);
