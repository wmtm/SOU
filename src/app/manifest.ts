import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "S.O.U. – Soyons Opulents… Un peu",
    short_name: "S.O.U.",
    description: "Sou après sou, on y arrive.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbfaf6",
    theme_color: "#0f6f68",
    lang: "fr",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
