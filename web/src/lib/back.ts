declare global {
  interface Window {
    tapinMoved?: boolean;
    navigation?: { canGoBack: boolean; currentEntry?: { index: number } | null; entries?: () => { url: string | null }[] };
  }
}

/** 바로 앞 화면이 탭인인지. 링크로 바로 들어왔다면 뒤로 갔을 때 사이트를 떠나므로 false. */
export const cameFromInside = (): boolean => window.navigation?.canGoBack ?? window.tapinMoved ?? false;

/** 일을 마치고 href로 간다. 바로 앞 화면이 href면 그리로 돌아가서, 같은 화면이 두 번 쌓이지 않게 한다. */
export function finishTo(router: { back: () => void; replace: (href: string) => void }, href: string) {
  const nav = window.navigation;
  const before = nav?.entries?.()[(nav.currentEntry?.index ?? 0) - 1]?.url;
  if (before && new URL(before).pathname === href) router.back();
  else router.replace(href);
}
