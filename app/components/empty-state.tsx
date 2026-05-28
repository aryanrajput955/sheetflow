"use client";

import { FileSpreadsheet, MousePointerClick, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type EmptyStateProps = {
  onLoadSample: () => void;
};

export default function EmptyState({ onLoadSample }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-6 rounded-3xl border border-dashed border-border bg-card/70 px-8 py-14 text-center">
      <div className="flex items-center gap-3 text-primary">
        <FileSpreadsheet className="h-6 w-6" />
        <Sparkles className="h-6 w-6" />
      </div>
      <div className="space-y-2">
        <h3 className="text-xl font-semibold">Drop an Excel or CSV file to begin</h3>
        <p className="text-sm text-muted-foreground">
          SheetFlow parses large spreadsheets instantly and lets you search numeric data without delay.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="accent" size="md" onClick={onLoadSample}>
          <MousePointerClick className="h-4 w-4" />
          Load Sample Data
        </Button>
      </div>
    </div>
  );
}
