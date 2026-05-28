"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Download, Moon, Sun } from "lucide-react";
import * as XLSX from "xlsx";
import type { CellCoord, SheetData, UploadMeta } from "@/lib/types";
import { parseCsvText, toColumnName } from "@/lib/sheet-utils";
import { sampleSheet } from "@/lib/sample-data";
import { useNumericSearch } from "@/hooks/use-numeric-search";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useTheme } from "@/hooks/use-theme";
import { useXlsxWorker } from "@/hooks/use-xlsx-worker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AnalyticsPanel from "@/components/analytics-panel";
import EmptyState from "@/components/empty-state";
import LoadingState from "@/components/loading-state";
import MatchMiniMap from "@/components/match-mini-map";
import RecentUploads from "@/components/recent-uploads";
import SearchBar from "@/components/search-bar";
import SheetViewer from "@/components/sheet-viewer";
import UploadPanel from "@/components/upload-panel";

const HISTORY_LIMIT = 6;
const UPLOAD_LIMIT = 4;

export default function SpreadsheetDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialSheet = searchParams.get("sheet") ?? "";
  const { theme, setTheme } = useTheme();
  const { loadWorkbook, loadSheet } = useXlsxWorker();

  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [activeSheet, setActiveSheet] = useState<string>(initialSheet);
  const [sheetData, setSheetData] = useState<SheetData | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [selectedCell, setSelectedCell] = useState<CellCoord | null>(null);
  const [filterMatchesOnly, setFilterMatchesOnly] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pinnedColumns, setPinnedColumns] = useState<number[]>([]);

  const [searchHistory, setSearchHistory] = useLocalStorage<string[]>("sheetflow-search", []);
  const [recentUploads, setRecentUploads] = useLocalStorage<UploadMeta[]>("sheetflow-uploads", []);

  const { result: searchResult } = useNumericSearch(sheetData?.rows ?? [], searchQuery);
  const matches = searchResult.matches;

  const focusMatch = useCallback(
    (nextIndex: number) => {
      if (matches.length === 0) {
        return;
      }
      const normalized = (nextIndex + matches.length) % matches.length;
      const match = matches[normalized];
      setActiveMatchIndex(normalized);
      setSelectedCell({ row: match.row, col: match.col, value: match.value });
    },
    [matches]
  );

  const visibleRows = useMemo(() => {
    if (!sheetData) {
      return [] as number[];
    }
    if (!filterMatchesOnly || matches.length === 0) {
      return Array.from({ length: sheetData.rowCount }, (_, index) => index);
    }
    const uniqueRows = new Set(matches.map((match) => match.row));
    return Array.from(uniqueRows.values()).sort((a, b) => a - b);
  }, [filterMatchesOnly, matches, sheetData]);

  const visibleRowIndexMap = useMemo(() => {
    const map = new Map<number, number>();
    visibleRows.forEach((rowIndex, index) => {
      map.set(rowIndex, index);
    });
    return map;
  }, [visibleRows]);

  useEffect(() => {
    if (matches.length > 0) {
      setActiveMatchIndex(0);
    }
  }, [matches]);

  useEffect(() => {
    if (matches.length === 0) {
      setSelectedCell(null);
      return;
    }
    const match = matches[activeMatchIndex];
    if (!match) {
      return;
    }
    setSelectedCell({ row: match.row, col: match.col, value: match.value });
  }, [activeMatchIndex, matches]);

  useEffect(() => {
    if (sheetNames.length === 0) {
      return;
    }
    if (!sheetNames.includes(activeSheet)) {
      setActiveSheet(sheetNames[0]);
    }
  }, [activeSheet, sheetNames]);

  useEffect(() => {
    if (!searchResult.query) {
      return;
    }
    setSearchHistory((prev) => {
      const next = [searchResult.query, ...prev.filter((item) => item !== searchResult.query)];
      return next.slice(0, HISTORY_LIMIT);
    });
  }, [searchResult.query, setSearchHistory]);

  const searchParamsString = searchParams.toString();

  useEffect(() => {
    const current = searchParamsString;
    const params = new URLSearchParams(current);
    if (searchResult.query) {
      params.set("q", searchResult.query);
    } else {
      params.delete("q");
    }
    if (activeSheet) {
      params.set("sheet", activeSheet);
    }
    const next = params.toString();
    if (next === current) {
      return;
    }
    router.replace(next ? `?${next}` : "/");
  }, [searchResult.query, activeSheet, router, searchParamsString]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target && ["INPUT", "TEXTAREA"].includes(target.tagName);
      if (isTyping) {
        return;
      }
      if (event.key === "Enter" && matches.length > 0) {
        const next = event.shiftKey ? -1 : 1;
        focusMatch(activeMatchIndex + next);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeMatchIndex, focusMatch, matches.length]);

  const updateProgress = useCallback(() => {
    setProgress(12);
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev < 90 ? prev + Math.round(Math.random() * 6) : prev));
    }, 120);
    return () => window.clearInterval(timer);
  }, []);

  const handleWorkbookLoaded = useCallback(
    (data: SheetData, names: string[], sheetName: string, source: UploadMeta["source"], fileName: string) => {
      setSheetData(data);
      setSheetNames(names);
      setActiveSheet(sheetName);
      setSelectedCell(null);
      setPinnedColumns([]);
      setSearchQuery("");
      setError(null);

      const upload: UploadMeta = {
        id: crypto.randomUUID(),
        name: fileName,
        rows: data.rowCount,
        cols: data.colCount,
        importedAt: new Date().toISOString(),
        source,
      };
      setRecentUploads((prev) => [upload, ...prev].slice(0, UPLOAD_LIMIT));
    },
    [setRecentUploads]
  );

  const handleFileUpload = useCallback(
    async (file: File) => {
      setLoading(true);
      setError(null);
      const stopProgress = updateProgress();
      try {
        const response = await loadWorkbook(file);
        if (response.type === "error") {
          throw new Error(response.message);
        }
        if (response.type === "loaded") {
          handleWorkbookLoaded(response.data, response.sheetNames, response.activeSheet, "file", file.name);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("File upload error:", err);
        setError(`Upload failed: ${msg}`);
      } finally {
        stopProgress();
        setProgress(100);
        setTimeout(() => setProgress(0), 800);
        setLoading(false);
      }
    },
    [handleWorkbookLoaded, loadWorkbook, updateProgress]
  );

  const handleCsvImport = useCallback(
    (csvText: string) => {
      if (!csvText.trim()) {
        return;
      }
      setLoading(true);
      const stopProgress = updateProgress();
      try {
        const data = parseCsvText("CSV Import", csvText);
        handleWorkbookLoaded(data, [data.name], data.name, "csv", "CSV Import");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse CSV text.");
      } finally {
        stopProgress();
        setProgress(100);
        setTimeout(() => setProgress(0), 800);
        setLoading(false);
      }
    },
    [handleWorkbookLoaded, updateProgress]
  );

  const handleSheetChange = useCallback(
    async (sheetName: string) => {
      if (!sheetName || sheetName === activeSheet) {
        return;
      }
      setActiveSheet(sheetName);
      setLoading(true);
      const stopProgress = updateProgress();
      try {
        const response = await loadSheet(sheetName);
        if (response.type === "sheet") {
          setSheetData(response.data);
          setSelectedCell(null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("Sheet load error:", err);
        setError(`Load failed: ${msg}`);
      } finally {
        stopProgress();
        setProgress(100);
        setTimeout(() => setProgress(0), 800);
        setLoading(false);
      }
    },
    [activeSheet, loadSheet, updateProgress]
  );

  const handleExportMatches = useCallback(() => {
    if (!sheetData || matches.length === 0) {
      return;
    }
    const header = ["#", "Row", "Column", "Column Name", "Value"];
    const rows = matches.map((match, index) => [
      String(index + 1),
      String(match.row + 1),
      String(match.col + 1),
      toColumnName(match.col),
      match.value,
    ]);
    const sheet = XLSX.utils.aoa_to_sheet([header, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Matches");
    XLSX.writeFile(workbook, "sheetflow-matches.xlsx");
  }, [matches, sheetData]);

  const handleLoadSample = useCallback(() => {
    handleWorkbookLoaded(sampleSheet, [sampleSheet.name], sampleSheet.name, "sample", "Sample Data");
  }, [handleWorkbookLoaded]);

  const handleTogglePinColumn = useCallback(
    (colIndex: number) => {
      setPinnedColumns((prev) => {
        const next = prev.includes(colIndex)
          ? prev.filter((col) => col !== colIndex)
          : [...prev, colIndex];
        return next.sort((a, b) => a - b);
      });
    },
    []
  );

  const currentUpload = recentUploads[0] ?? null;

  return (
    <div className="min-h-screen bg-grid">
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-background via-background to-accent/30" />
        <header className="relative mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.4em] text-muted-foreground">
              SheetFlow
            </p>
            <h1 className="text-3xl font-semibold">High-performance numeric search</h1>
            <p className="text-sm text-muted-foreground">
              Upload Excel or import CSV and explore data instantly.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {theme === "dark" ? "Light" : "Dark"}
            </Button>
          </div>
        </header>
      </div>

      <main className="mx-auto w-full max-w-7xl space-y-10 px-6 pb-16">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <UploadPanel
            onFileUpload={handleFileUpload}
            onCsvImport={handleCsvImport}
            onLoadSample={handleLoadSample}
            loading={loading}
            progress={progress}
            error={error}
          />
          <div className="space-y-6">
            <AnalyticsPanel sheetData={sheetData} search={searchResult} latestUpload={currentUpload} />
            <RecentUploads uploads={recentUploads} />
          </div>
        </div>

        <Card className="space-y-6 bg-card/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Spreadsheet Viewer</h2>
              <p className="text-sm text-muted-foreground">
                Sticky headers, pinned columns, and virtualized scrolling for huge datasets.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExportMatches} disabled={matches.length === 0}>
                <Download className="h-4 w-4" />
                Export matches
              </Button>
              <Button variant="outline" size="sm" onClick={() => setZoom((prev) => Math.max(0.8, prev - 0.1))}>
                -
              </Button>
              <Button variant="outline" size="sm" onClick={() => setZoom((prev) => Math.min(1.4, prev + 0.1))}>
                +
              </Button>
              {sheetNames.length > 0 ? (
                <Select value={activeSheet} onValueChange={handleSheetChange}>
                  <SelectTrigger className="min-w-40">
                    <SelectValue placeholder="Select sheet" />
                  </SelectTrigger>
                  <SelectContent>
                    {sheetNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="min-w-40">
                  <div className="flex h-10 items-center justify-center rounded-2xl border border-border bg-muted px-3 text-sm text-muted-foreground">
                    No sheets loaded
                  </div>
                </div>
              )}
            </div>
          </div>

          <SearchBar
            query={searchQuery}
            onQueryChange={setSearchQuery}
            matchCount={matches.length}
            activeIndex={activeMatchIndex}
            onNext={() => focusMatch(activeMatchIndex + 1)}
            onPrev={() => focusMatch(activeMatchIndex - 1)}
            onClear={() => setSearchQuery("")}
            history={searchHistory}
            onHistorySelect={(value) => setSearchQuery(value)}
            filterMatchesOnly={filterMatchesOnly}
            onToggleFilter={setFilterMatchesOnly}
          />

          {loading ? (
            <LoadingState />
          ) : sheetData ? (
            <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
              <SheetViewer
                sheet={sheetData}
                matches={matches}
                activeMatchIndex={activeMatchIndex}
                onActiveMatchChange={setActiveMatchIndex}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                zoom={zoom}
                pinnedColumns={pinnedColumns}
                onTogglePinColumn={handleTogglePinColumn}
                visibleRows={visibleRows}
                visibleRowIndexMap={visibleRowIndexMap}
              />
              <div className="flex flex-col items-center gap-4">
                <MatchMiniMap
                  totalRows={sheetData.rowCount}
                  matches={matches}
                  activeIndex={activeMatchIndex}
                  onSelectIndex={setActiveMatchIndex}
                />
                <div className="rounded-2xl border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  {matches.length} results found
                </div>
              </div>
            </div>
          ) : (
            <EmptyState onLoadSample={handleLoadSample} />
          )}
        </Card>
      </main>

      {sheetData ? (
        <div className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-border bg-card/90 px-4 py-2 shadow-lg backdrop-blur">
          <span className="text-xs text-muted-foreground">
            {matches.length} matches
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => focusMatch(activeMatchIndex - 1)}
            disabled={matches.length === 0}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => focusMatch(activeMatchIndex + 1)}
            disabled={matches.length === 0}
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={handleExportMatches}
            disabled={matches.length === 0}
          >
            Export
          </Button>
        </div>
      ) : null}
    </div>
  );
}
