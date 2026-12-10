"use client";

/**
 * Agentation: a browser toolbar for pinning design notes on real UI elements.
 * DEVELOPMENT ONLY. The root layout renders this component only when
 * NODE_ENV is "development", and the package is loaded with a dynamic import,
 * so production builds contain neither the toolbar nor its code.
 *
 * Use: run `npm run dev`, open the app on a desktop browser, press
 * Cmd+Shift+F (Ctrl+Shift+F on Windows), click any element, write a note,
 * then press C (or the Copy button) and paste the notes to Claude.
 */
import dynamic from "next/dynamic";

const Agentation = dynamic(() => import("agentation").then((m) => m.Agentation), { ssr: false });

export function DevAnnotations() {
  return <Agentation appName="PLOT TWIST!" copyFormat="markdown" />;
}
