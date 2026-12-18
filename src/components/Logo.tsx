"use client";
export function Logo({ size = "lg" }: { size?: "sm" | "lg" }) {
  return size === "sm" ? <span className="climate-logo text-[11px] sm:text-sm">PLOT TWIST!</span> : <h1 className="climate-logo text-center text-[clamp(24px,7vw,100px)]">PLOT TWIST!</h1>;
}
