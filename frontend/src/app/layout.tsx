import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tripmate",
  description: "Plan every trip in one place, and bring your friends along.",
  appleWebApp: { capable: true, title: "Tripmate", statusBarStyle: "default" },
  icons: { apple: "/icon-192.png", icon: "/icon-192.png" },
};

export const viewport: Viewport = { themeColor: "#faf4ef", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Photos come from here, so open the connection early. */}
        <link rel="preconnect" href="https://thumb.wikimedia.org" />
      </head>
      <body>
        <Providers>
          {/* A phone-sized column until the screen is wide enough for the side bar. Then each screen sets its own width. */}
          <main className="mx-auto min-h-dvh w-full max-w-xl lg:max-w-none has-[[data-wide]]:max-w-none pb-[env(safe-area-inset-bottom)]">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
