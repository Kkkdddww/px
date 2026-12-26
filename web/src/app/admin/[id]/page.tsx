import { Suspense } from "react";
import { AdminMatch } from "@/components/admin/AdminMatch";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <AdminMatch id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/admin/[id]">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
