"use client";

import { Gauge, Radar, Sparkles } from "lucide-react";
import type { SearchResult, SheetData, UploadMeta } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type AnalyticsPanelProps = {
  sheetData: SheetData | null;
  search: SearchResult;
  latestUpload: UploadMeta | null;
};

export default function AnalyticsPanel({ sheetData, search, latestUpload }: AnalyticsPanelProps) {
  return (
    <Card className="bg-card/80">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Search Analytics</CardTitle>
          <Badge variant="accent">
            <Sparkles className="mr-2 h-3 w-3" />
            Live
          </Badge>
        </div>
        <CardDescription>
          Performance and dataset signals optimized for numeric queries.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl border border-border bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Rows</p>
            <p className="text-lg font-semibold">{sheetData?.rowCount ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-border bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Columns</p>
            <p className="text-lg font-semibold">{sheetData?.colCount ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-border bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Total Cells</p>
            <p className="text-lg font-semibold">{search.totalCells}</p>
          </div>
          <div className="rounded-2xl border border-border bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Unique Values</p>
            <p className="text-lg font-semibold">{search.uniqueValues}</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/60 p-3 text-sm">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            <span>Search latency</span>
          </div>
          <span className="font-semibold">{search.durationMs} ms</span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/60 p-3 text-sm">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-muted-foreground" />
            <span>Latest upload</span>
          </div>
          <span className="font-semibold">
            {latestUpload ? latestUpload.name : "No uploads yet"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
