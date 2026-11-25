import type { Metadata } from "next";
import { Bai_Jamjuree, IBM_Plex_Sans_Thai, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { applicationOrigin } from "@/lib/environment/origin";
import "./globals.css";

const baiJamjuree = Bai_Jamjuree({
  subsets: ["thai", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-bai-jamjuree",
});
const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-ibm-plex-sans-thai",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(applicationOrigin()),
  title: { default: "Eve Commerce", template: "%s | Eve Commerce" },
  description: "A Thai and English general-goods store and shopping agent built with eve.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={`${baiJamjuree.variable} ${ibmPlexSansThai.variable} ${jetbrainsMono.variable}`}
      lang="th"
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
