import type { MetadataRoute } from "next";
import { isSampleData } from "@/lib/data";
import { blockedPaths } from "@/lib/public-pages";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...blockedPaths] },
    // Còn dữ liệu mẫu thì mọi trang đang noindex, nên chưa mời đọc sitemap.
    // Không chặn cả web ở đây, vì bị chặn thì máy tìm kiếm không thấy noindex.
    sitemap: isSampleData ? undefined : new URL("/sitemap.xml", siteUrl).href,
  };
}
