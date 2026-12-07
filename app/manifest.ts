import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "هبة رمضان — ميكب أرتيست وأتيليه",
    short_name: "هبة رمضان",
    description:
      "ميكب أرتيست وأتيليه فساتين زفاف وخطوبة وسواريه — التل الكبير، الإسماعيلية",
    start_url: "/",
    display: "standalone",
    background_color: "#FDFBF7",
    theme_color: "#C9A227",
    dir: "rtl",
    lang: "ar",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
