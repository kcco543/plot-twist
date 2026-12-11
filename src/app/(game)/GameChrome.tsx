"use client";

import { usePathname } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { CurrentWorldStrip } from "@/components/worlds/CurrentWorldStrip";

/**
 * The top bar and the "current world" strip for game screens.
 * Play hides both: it is the game itself, so it gets the whole window and
 * its own slim bar (scene name, Journal, Menu). Leaving Play happens from
 * its Menu (Edit cast, Edit setting, Quit to title).
 */
export function GameChrome() {
  const path = usePathname();
  if (path === "/play") return null;
  return (
    <>
      <AppBar />
      <CurrentWorldStrip />
    </>
  );
}
