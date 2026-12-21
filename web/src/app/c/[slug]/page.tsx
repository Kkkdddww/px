import { Suspense } from "react";
import { ComingSoon } from "@/components/ComingSoon";

/** QR 진입 주소: /c/{코트 slug}?src=qr — 3주차에 탭인 플로우로 바뀐다. */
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
