import Link from "next/link";

export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

/** 사업자등록을 하면 여기에 적는다: 상호, 대표, 사업자등록번호, 통신판매업 신고번호, 주소, 전화번호, 호스팅(Vercel). 비어 있으면 나오지 않는다. */
const BUSINESS: string[] = [];

export function SiteFooter() {
  return (
    <footer className="mt-14 text-[14px] text-[#6B7684]">
      <nav aria-label="도움말과 약관">
        <p className="-mx-2 flex flex-wrap text-[15px] font-semibold text-t2">
          <Item href="/faq">자주 묻는 질문</Item>
          <Item href="/refund">환불 규칙</Item>
          {CONTACT && (
            <a href={`mailto:${CONTACT}`} className="flex h-11 items-center px-2">
              물어보기
            </a>
          )}
        </p>
        <p className="-mx-2 flex flex-wrap font-medium">
          <Item href="/about">탭인 소개</Item>
          <Item href="/terms">이용약관</Item>
          <Item href="/privacy" bold>
            개인정보 처리방침
          </Item>
        </p>
      </nav>
      {BUSINESS.length > 0 && <p className="mt-2 text-[13px] leading-relaxed">{BUSINESS.join(" | ")}</p>}
    </footer>
  );
}

const Item = ({ href, bold, children }: { href: string; bold?: boolean; children: React.ReactNode }) => (
  <Link href={href} className={`flex h-11 items-center px-2 ${bold ? "font-bold" : ""}`}>
    {children}
  </Link>
);
