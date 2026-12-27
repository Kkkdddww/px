/** 이 탭에서 화면을 옮긴 적이 있는지. Navigation API가 없는 브라우저에서 뒤로 가기에 쓴다. */
export function onRouterTransitionStart(_url: string, type: "push" | "replace" | "traverse") {
  if (type === "push") window.tapinMoved = true;
}
