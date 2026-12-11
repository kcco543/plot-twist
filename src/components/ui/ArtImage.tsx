import type { ArtAsset } from "@/assets/manifest";

/**
 * Shows a replaceable pixel-art asset with nearest-neighbor scaling.
 * The box always keeps the art's own aspect ratio, so art is never stretched.
 * Placeholder art gets a small tag so it can't be mistaken for final artwork.
 */
export function ArtImage({
  art,
  alt,
  className = "",
  showTag = true,
  tagLabel = "Placeholder",
  tagPosition = "bottom",
  fit = "contain",
  focus,
}: {
  art: ArtAsset;
  alt: string;
  className?: string;
  showTag?: boolean;
  tagLabel?: string;
  tagPosition?: "top" | "bottom";
  /**
   * contain = whole image, letterboxed; cover = cropped (never stretched);
   * native = drawn at 1 art pixel per CSS pixel and cropped around `focus`,
   * so small thumbnails stay perfectly crisp instead of being resampled.
   */
  fit?: "contain" | "cover" | "native";
  /** CSS object-position for cover/native crops, e.g. "50% 60%". */
  focus?: string;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${art.width} / ${art.height}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pixel art must not be resampled by next/image */}
      <img
        src={art.src}
        alt={alt}
        width={art.width}
        height={art.height}
        draggable={false}
        className={`pixelated absolute inset-0 h-full w-full ${fit === "native" ? "object-none" : fit === "cover" ? "object-cover" : "object-contain"}`}
        style={focus ? { objectPosition: focus } : undefined}
      />
      {/* Placeholder art is flagged for the team in development only; players never see the badge. */}
      {showTag && art.placeholder && process.env.NODE_ENV === "development" && (
        <span
          className={`absolute right-1 ${tagPosition === "top" ? "top-1" : "bottom-1"} rounded-[2px] bg-black/55 px-1.5 py-0.5 text-[10px] leading-none text-white/70`}
        >
          {tagLabel}
        </span>
      )}
    </div>
  );
}
