import type { Metadata, Viewport } from "next";
import "./globals.css";
import IntroCard from "@/components/IntroCard";

export const metadata: Metadata = {
  title: "LOCI",
  description: "A city you explore where people you trust have left trails for you to find.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F4ECDD",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="phone">
          {children}
          <IntroCard />
        </main>
      </body>
    </html>
  );
}
