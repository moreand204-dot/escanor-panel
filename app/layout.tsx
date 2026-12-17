import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { title: "𝐄𝐒𝐂𝐀𝐍𝛩𝐑 بانل", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-bg">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2"><Link href="/" className="font-bold">𝐄𝐒𝐂𝐀𝐍𝛩𝐑 بانل</Link>{process.env.DEMO_MODE === "true" && <span className="rounded bg-yellow-400/15 px-2 py-0.5 text-xs text-yellow-300">وضع تجريبي</span>}</div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-5">{children}</main>
      </body>
    </html>
  );
}
