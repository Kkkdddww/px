import { Suspense } from "react";
import { ComingSoon } from "@/components/ComingSoon";

/** 코트 주소 /c/{slug}. 공유 링크로 열리고, (선택) QR은 ?k={비밀 키}로 GPS를 건너뛴다. 3주차에 탭인 플로우로 바뀐다. */
export default function Page({ params }: PageProps<"/c/[slug]">) {
  return (
    <ComingSoon title="지금 코트에 몇 명 있어요?" week="3주차" tab="tapin">
      <Suspense fallback={null}>
        {params.then(({ slug }) => (
          <p className="mt-6 rounded-2xl bg-fill px-4 py-3 text-sm font-semibold text-t2">
            코트 주소: <span className="text-t1">{slug}</span>
          </p>
        ))}
      </Suspense>
    </ComingSoon>
  );
}
