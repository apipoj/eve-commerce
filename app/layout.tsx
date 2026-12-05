import type { Metadata } from "next";
import { Bai_Jamjuree, IBM_Plex_Sans_Thai, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { applicationOrigin } from "@/lib/environment/origin";
import { htmlLang } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/storefront/seo";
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

// Every route starts as noindex. Public storefront layouts opt in through the INDEXABLE flag.
export const metadata: Metadata = {
  metadataBase: new URL(applicationOrigin()),
  title: { default: "Eve Commerce", template: "%s | Eve Commerce" },
  description: "A Thai and English general-goods store and shopping agent built with eve.",
  robots: NOINDEX,
  openGraph: { siteName: "Eve Commerce (demo)", locale: "th_TH", type: "website" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      className={`${baiJamjuree.variable} ${ibmPlexSansThai.variable} ${jetbrainsMono.variable}`}
      lang={htmlLang(locale)}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
