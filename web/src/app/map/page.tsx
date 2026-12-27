import type { Metadata } from "next";
import { PeopleHome } from "@/components/PeopleHome";

export const metadata: Metadata = {
  alternates: { canonical: "/map" },
  title: "농구인 지도 | 탭인",
  description: "우리 동네에 농구하는 사람이 몇 명 있는지 지도로 보세요.",
};

export default function Page() {
  return <PeopleHome />;
}
