"use client";

import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  matchCount: number;
  activeIndex: number;
  onNext: () => void;
  onPrev: () => void;
  onClear: () => void;
  history: string[];
  onHistorySelect: (value: string) => void;
  filterMatchesOnly: boolean;
  onToggleFilter: (value: boolean) => void;
};

export default function SearchBar({
  query,
  onQueryChange,
  matchCount,
  activeIndex,
  onNext,
  onPrev,
  onClear,
  history,
  onHistorySelect,
  filterMatchesOnly,
  onToggleFilter,
}: SearchBarProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-border bg-card/90 p-4 shadow-sm">
        <div className="flex flex-1 items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (event.shiftKey) {
                  onPrev();
                } else {
                  onNext();
                }
              }
            }}
            placeholder="Search numeric values (supports multiple terms)"
            className="border-none bg-transparent focus-visible:ring-0"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={onPrev} disabled={matchCount === 0}>
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={onNext} disabled={matchCount === 0}>
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onClear}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Badge variant="accent">
            {matchCount === 0
              ? "No matches"
              : `Viewing ${activeIndex + 1} of ${matchCount}`}
          </Badge>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Filter rows</span>
            <Switch checked={filterMatchesOnly} onCheckedChange={onToggleFilter} />
          </div>
        </div>
      </div>
      {history.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="uppercase tracking-[0.2em]">Recent</span>
          {history.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onHistorySelect(item)}
              className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-foreground transition hover:bg-accent"
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
