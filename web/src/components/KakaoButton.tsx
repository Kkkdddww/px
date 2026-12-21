/** 카카오톡 공유 버튼 (카카오 노란색, 말풍선 아이콘). */
export function KakaoButton({ onClick, children = "카카오톡으로 알리기" }: { onClick: () => void; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-kakao text-[17px] font-bold text-[#191919] active:brightness-95"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <path
          d="M12 3.5c-5.2 0-9.4 3.3-9.4 7.4 0 2.6 1.7 4.9 4.3 6.2l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.4 0 .9.1 1.3.1 5.2 0 9.4-3.3 9.4-7.4S17.2 3.5 12 3.5z"
          fill="#191919"
        />
      </svg>
      {children}
    </button>
  );
}
