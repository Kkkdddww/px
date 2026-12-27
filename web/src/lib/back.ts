declare global {
  interface Window {
    tapinMoved?: boolean;
    navigation?: { canGoBack: boolean; currentEntry?: { index: number } | null; entries?: () => { url: string | null }[] };
  }
}

/** 바로 앞 화면이 탭인인지. 링크로 바로 들어왔다면 뒤로 갔을 때 사이트를 떠나므로 false. */
export const cameFromInside = (): boolean => window.navigation?.canGoBack ?? window.tapinMoved ?? false;

/** 바로 앞에 본 탭인 화면의 주소(경로만). 모르면 null */
function pathBefore(): string | null {
  const nav = window.navigation;
  const url = nav?.entries?.()[(nav.currentEntry?.index ?? 0) - 1]?.url;
  return url ? new URL(url).pathname : null;
}

/** 로그인 창을 닫는다. 앞 화면이 카카오나 로그인 창이면 그리로 가지 않고 href로 간다. */
export function closeTo(router: { back: () => void; replace: (href: string) => void }, href: string) {
  const before = pathBefore();
  if (before ? before !== "/login" : !window.navigation && cameFromInside()) router.back();
  else router.replace(href);
}

/** 일을 마치고 href로 간다. 바로 앞 화면이 href면 그리로 돌아가서, 같은 화면이 두 번 쌓이지 않게 한다. */
export function finishTo(router: { back: () => void; replace: (href: string) => void }, href: string) {
  if (pathBefore() === href) router.back();
  else router.replace(href);
}
