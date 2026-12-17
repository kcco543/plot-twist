"use client";

import { useEffect, useRef } from "react";
import { characterArt } from "@/assets/manifest";
import { FRAME_EDITS, analyzeSprite, makeFrame, type FrameEdit } from "@/lib/sprites/frames";

/**
 * Development-only frame sheet: every pixel edit (lib/sprites/frames.ts) for
 * every built-in sprite, drawn at 4×, so the frames can be checked pixel by
 * pixel. Not available in production (middleware.ts).
 */
const ROWS: (FrameEdit[] | null)[] = [null, ...FRAME_EDITS.map((e) => [e]), ["blush", "lookDown"], ["laugh", "waveA"]];

export default function FrameSheet() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const out = ref.current!.getContext("2d")!;
    out.imageSmoothingEnabled = false;
    characterArt.forEach((art, col) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 32;
        const x = c.getContext("2d")!;
        x.drawImage(img, 0, 0);
        const px = { w: 32, h: 32, data: x.getImageData(0, 0, 32, 32).data };
        const face = analyzeSprite(px);
        ROWS.forEach((edits, row) => {
          const f = edits ? makeFrame(px, face, edits) : px;
          x.putImageData(new ImageData(new Uint8ClampedArray(f.data), 32, 32), 0, 0);
          out.drawImage(c, row * 36 * 4, col * 36 * 4, 128, 128);
        });
      };
      img.src = art.sprite.src;
    });
  }, []);
  return (
    <main style={{ padding: 16, background: "#9a9a9a", minHeight: "100vh" }}>
      <p style={{ font: "12px monospace" }}>base · {FRAME_EDITS.join(" · ")} · blush+lookDown · laugh+waveA</p>
      <canvas ref={ref} width={ROWS.length * 36 * 4} height={characterArt.length * 36 * 4} style={{ imageRendering: "pixelated" }} />
    </main>
  );
}
