"use client";

import { useEffect, useMemo, useState } from "react";
import type { SearchResult } from "../lib/types";
import { buildNumericIndex, searchNumericIndex } from "../lib/sheet-index";
import { useDebouncedValue } from "./use-debounced-value";

const EMPTY_INDEX = buildNumericIndex([]);

export function useNumericSearch(rows: string[][], query: string) {
  // Avoid rebuilding an index for an inline empty array (which may be recreated each render).
  // Rebuild only when the row count changes to keep identity stable and prevent effect loops.
  const index = useMemo(() => {
    if (!rows || rows.length === 0) return EMPTY_INDEX;
    return buildNumericIndex(rows);
  }, [rows.length]);
  const debouncedQuery = useDebouncedValue(query, 1000);
  const [result, setResult] = useState<SearchResult>({
    query: "",
    matches: [],
    durationMs: 0,
    totalCells: index.totalCells,
    uniqueValues: index.uniqueValues.length,
  });

  useEffect(() => {
    const started = performance.now();
    const matches = searchNumericIndex(index, debouncedQuery);
    const durationMs = Math.round(performance.now() - started);
    setResult({
      query: debouncedQuery,
      matches,
      durationMs,
      totalCells: index.totalCells,
      uniqueValues: index.uniqueValues.length,
    });
  }, [debouncedQuery, index]);

  return { result, index };
}
