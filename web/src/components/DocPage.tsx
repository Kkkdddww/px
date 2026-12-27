import { StepPage } from "./MatchUi";
import { CONTACT, SiteFooter } from "./SiteFooter";

/** 글로 된 화면: 자주 묻는 질문, 환불 규칙, 이용약관, 개인정보 처리방침 */
export function DocPage({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <StepPage back="/">
      <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">{title}</h1>
      {lead && <p className="mt-2 text-[16px] font-medium text-t2">{lead}</p>}
      {children}
      <SiteFooter />
    </StepPage>
  );
}

export function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 text-[16px] leading-relaxed font-medium text-t2">
      <h2 className="mb-2 text-[18px] font-bold text-t1">{title}</h2>
      <ul className="grid list-disc gap-1.5 pl-5 marker:text-t4">{children}</ul>
    </section>
  );
}

export const ContactLine = () =>
  CONTACT ? (
    <a href={`mailto:${CONTACT}`} className="font-bold text-t1 underline underline-offset-2">
      {CONTACT}
    </a>
  ) : (
    "문의 주소를 준비하고 있어요"
  );
