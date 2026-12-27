declare global {
  interface Window {
    tapinMoved?: boolean;
    navigation?: { canGoBack: boolean };
  }
}

/** 바로 앞 화면이 탭인인지. 링크로 바로 들어왔다면 뒤로 갔을 때 사이트를 떠나므로 false. */
export const cameFromInside = (): boolean => window.navigation?.canGoBack ?? window.tapinMoved ?? false;
