import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// 내 화면과 신청 화면은 각 페이지의 robots 메타로 뺀다. 여기서 막으면 그 표시를 읽지 못한다.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
