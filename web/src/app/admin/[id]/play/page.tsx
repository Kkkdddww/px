import { Suspense } from "react";
import { AdminPlay } from "@/components/admin/AdminPlay";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <AdminPlay id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/admin/[id]/play">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
