"use client";

import { cn } from "@/lib/utils";
import type { CellCoord } from "@/lib/types";

type MatchMiniMapProps = {
  totalRows: number;
  matches: CellCoord[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
};

export default function MatchMiniMap({
  totalRows,
  matches,
  activeIndex,
  onSelectIndex,
}: MatchMiniMapProps) {
  if (totalRows === 0 || matches.length === 0) {
    return (
      <div className="flex h-48 w-6 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground">
        0
      </div>
    );
  }

  const limit = matches.length > 320 ? 320 : matches.length;
  const step = Math.max(1, Math.floor(matches.length / limit));
  const markers = matches.filter((_, index) => index % step === 0);

  return (
    <div className="relative h-48 w-6 rounded-full bg-muted">
      {markers.map((match, index) => {
        const top = (match.row / Math.max(1, totalRows - 1)) * 100;
        const matchIndex = index * step;
        return (
          <button
            key={`${match.row}-${match.col}-${matchIndex}`}
            type="button"
            onClick={() => onSelectIndex(matchIndex)}
            className={cn(
              "absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full transition",
              matchIndex === activeIndex
                ? "bg-primary shadow"
                : "bg-accent hover:bg-primary"
            )}
            style={{ top: `${top}%` }}
            aria-label={`Jump to match ${matchIndex + 1}`}
          />
        );
      })}
    </div>
  );
}
