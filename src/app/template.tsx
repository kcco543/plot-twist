/** Re-mounts on every navigation: the new screen settles 8px upward while the pixel transition clears (MOTION-SYSTEM.md §4). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="lp-page-in">{children}</div>;
}
