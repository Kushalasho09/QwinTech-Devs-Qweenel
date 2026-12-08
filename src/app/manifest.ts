import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Qweenel PG OS",
    short_name: "Qweenel",
    description:
      "Automated WhatsApp meal polls, rent & electricity billing, and PG management by Qwintech Devs.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6f5",
    theme_color: "#059669",
    icons: [
      {
        src: "/api/pwa-icon?size=192",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/api/pwa-icon?size=512",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
