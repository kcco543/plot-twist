import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Noto_Sans_SC, Noto_Serif_SC, Pixelify_Sans, Press_Start_2P, Silkscreen, ZCOOL_QingKe_HuangYou } from "next/font/google";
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
// Bright Adventure type: two families. Inter for the interface; Fraunces (a soft, expressive serif)
// for display moments, world and character names, and story text. Chinese falls back to Noto Sans / Serif SC.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["SOFT", "opsz"] });
// Song-style serif: the Chinese partner of Fraunces (titles, names, story text)
const notoSerifSC = Noto_Serif_SC({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-noto-serif-sc", preload: false });

export const metadata: Metadata = {
  title: "PLOT TWIST!",
  description: "You create the characters. They create the chaos. 角色由你创造，混乱由他们制造。",
  applicationName: "PLOT TWIST!",
  appleWebApp: { capable: true, title: "PLOT TWIST!", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#F9EBCF",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pressStart.variable} ${pixelify.variable} ${silkscreen.variable} ${zcool.variable} ${notoSC.variable} ${notoSerifSC.variable} ${inter.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        {/* Tiny static script: paints the saved world skin before the page is drawn (no flash of the brand theme).
            It lives at the top of <body>, not in <head>: React hydrates <head> by skipping over the tags Next and
            webpack put there, and a chunk <script> webpack had already added could be taken for this one, which
            made the whole page fail to hydrate on some loads. In <body> the match is exact. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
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
