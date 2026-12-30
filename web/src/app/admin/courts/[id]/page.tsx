import { Suspense } from "react";
import { AdminGym } from "@/components/admin/AdminGym";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  return <AdminGym id={(await params).id} />;
}

export default function Page({ params }: PageProps<"/admin/courts/[id]">) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
