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
        src: "/logo/logo-dresses.jpg",
        sizes: "150x150",
        type: "image/jpeg",
        purpose: "any",
      },
    ],
  };
}
