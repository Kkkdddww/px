import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const PATHS = ["", "/about", "/season", "/faq", "/level", "/refund", "/courts", "/map", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `${SITE}${path}` }));
}
