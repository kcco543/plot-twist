import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { PixelIcon, type IconName } from "./PixelIcon";

/** Homepage-only native controls. Pixel edge-bar technique adapted from
 * 8bitcn/ui (MIT), components/ui/8bit/button.tsx.
 * See docs/licenses/8bitcn-ui-MIT.txt. No motion or global theme dependency. */
type Props = {
  variant?: "primary" | "yellow" | "cream" | "quiet";
  icon?: IconName;
  className?: string;
  children: ReactNode;
};
function content(icon: Props["icon"], children: ReactNode) {
  return <>{icon && <PixelIcon name={icon} size={16} />}{children}</>;
}
function style(variant: Props["variant"], extra: string) {
  return `storybook-button storybook-${variant ?? "cream"} ${extra}`;
}
export function StorybookButton({ variant, icon, className = "", children, type = "button", ...props }: Props & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} type={type} className={style(variant, className)}>{content(icon, children)}</button>;
}
export function StorybookLink({ variant, icon, className = "", children, ...props }: Props & ComponentProps<typeof Link>) {
  return <Link {...props} className={style(variant, className)}>{content(icon, children)}</Link>;
}
