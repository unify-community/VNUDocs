import type { MetadataRoute } from "next";
import { siteDescription } from "@/lib/site";
import { vnudocsTheme } from "@/themes/vnudocs/vnudocs";

export default function manifest(): MetadataRoute.Manifest {
  const background = String(vnudocsTheme.tokens["--color-background-body"]);
  return {
    name: "VNUDocs",
    short_name: "VNUDocs",
    description: siteDescription,
    lang: "vi",
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
