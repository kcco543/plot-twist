import type { CSSProperties, ElementType } from "react";

/**
 * TEXT REVEAL: titles, chapters and narration arrive word by word
 * (MOTION-SYSTEM.md §5). Each word rises 0.35em out of a soft blur, 45 ms
 * after the one before, over --dur-story. Chinese has no spaces, so it is
 * revealed in two-character groups instead. Screen readers get the plain
 * sentence (aria-label); reduced motion shows it at once (living-pixels.css).
 */
export function TextReveal({
  text,
  as: Tag = "span",
  className = "",
  delay = 0,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  /** Extra delay before the first word, in ms. */
  delay?: number;
}) {
  const cjk = /[㐀-鿿豈-﫿]/.test(text);
  const parts = cjk ? (text.match(/[\s\S]{1,2}/g) ?? [text]) : text.split(/(\s+)/);
  let i = 0;
  return (
    <Tag className={className} aria-label={text}>
      {parts.map((p, k) =>
        /^\s+$/.test(p) ? (
          " "
        ) : (
          <span key={k} aria-hidden className="lp-word" style={{ "--i": Math.min(i++, 18), "--d": `${delay}ms` } as CSSProperties}>
            {p}
          </span>
        ),
      )}
    </Tag>
  );
}
