import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "S.O.U. – Soyons Opulents… Un peu", template: "%s · S.O.U." },
  description: "Sou après sou, on y arrive. Notre carnet d'investissement à deux.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "S.O.U.", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0f6f68",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
