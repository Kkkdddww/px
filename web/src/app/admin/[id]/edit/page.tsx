import { Suspense } from "react";
import { MatchForm } from "@/components/admin/MatchForm";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <MatchForm id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/admin/[id]/edit">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
