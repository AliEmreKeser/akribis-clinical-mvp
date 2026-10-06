import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// latin-ext altkümesi Türkçe karakterler (ğ, ş, ı, İ, ç, ö, ü) için gerekli.
// Yalnızca "latin" bırakılırsa bu harfler yedek fontla çizilir ve metin bozuk görünür.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Anamnez Taslağı — Hekim Aracı",
  description:
    "Muayene kaydından yapılandırılmış anamnez taslağı ve eksiklik kontrolü. Çıktılar hekim onayı gerektirir.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
