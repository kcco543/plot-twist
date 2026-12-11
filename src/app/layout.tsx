import type { Metadata, Viewport } from "next";
import { Inter, Newsreader, Noto_Sans_SC, Noto_Serif_SC, Pixelify_Sans, Press_Start_2P, Silkscreen, ZCOOL_QingKe_HuangYou } from "next/font/google";
import { AppEffects } from "@/components/AppEffects";
import { PixelTransition } from "@/components/motion/PixelTransition";
import { DevAnnotations } from "@/components/dev/DevAnnotations";
import { CloudSavesHost } from "@/components/sync/CloudSavesModal";
import { WorldThemeApplier } from "@/components/theme/WorldThemeApplier";
import { THEME_BOOT_SCRIPT } from "@/lib/theme/apply";
import "./globals.css";
import "./living-pixels.css";

// Latin pixel faces
const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-press-start" });
const pixelify = Pixelify_Sans({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-pixelify" });
const silkscreen = Silkscreen({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-silkscreen" });
// Chinese faces: loaded on demand (unicode-range), so not preloaded
const zcool = ZCOOL_QingKe_HuangYou({ weight: "400", subsets: ["latin"], variable: "--font-zcool", preload: false });
const notoSC = Noto_Sans_SC({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-noto-sc", preload: false });
// Interface sans (Play's minimal UI) and an editorial serif (the Journal). Chinese falls back to Noto SC.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", preload: false });
// Song-style serif: Ancient China display headings only (never body text)
const notoSerifSC = Noto_Serif_SC({ weight: ["600"], subsets: ["latin"], variable: "--font-noto-serif-sc", preload: false });

export const metadata: Metadata = {
  title: "PLOT TWIST!",
  description: "You create the characters. They create the chaos. 角色由你创造，混乱由他们制造。",
  applicationName: "PLOT TWIST!",
  appleWebApp: { capable: true, title: "PLOT TWIST!", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#161816",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pressStart.variable} ${pixelify.variable} ${silkscreen.variable} ${zcool.variable} ${notoSC.variable} ${notoSerifSC.variable} ${inter.variable} ${newsreader.variable}`} suppressHydrationWarning>
      <head>
        {/* Tiny static script: paints the saved world skin before hydration (no flash of the brand theme). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <AppEffects />
        <WorldThemeApplier />
        {children}
        <CloudSavesHost />
        <PixelTransition />
        {/* Design annotation toolbar: `next dev` only, never in production builds. */}
        {process.env.NODE_ENV === "development" && <DevAnnotations />}
      </body>
    </html>
  );
}
