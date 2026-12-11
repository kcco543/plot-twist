import { GameChrome } from "./GameChrome";

/** Shared chrome for all in-game screens (not the title screen). Play draws its own slim bar instead. */
export default function GameLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <GameChrome />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
