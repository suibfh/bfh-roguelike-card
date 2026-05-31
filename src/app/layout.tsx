import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brave the Spire",
  description: "Local-storage MVP for a BFH inspired roguelike card game."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
