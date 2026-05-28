import Fuse from "fuse.js";
import type { CellCoord } from "./types";

export type NumericIndex = {
  valueMap: Map<string, CellCoord[]>;
  uniqueValues: string[];
  fuse: Fuse<string>;
  totalCells: number;
  rowCount: number;
  colCount: number;
};

export function buildNumericIndex(rows: string[][]): NumericIndex {
  const valueMap = new Map<string, CellCoord[]>();
  let totalCells = 0;
  let rowCount = rows.length;
  let colCount = 0;

  rows.forEach((row, rowIndex) => {
    colCount = Math.max(colCount, row.length);
    row.forEach((value, colIndex) => {
      totalCells += 1;
      const normalized = value.trim();
      if (!normalized) {
        return;
      }
      const entry: CellCoord = { row: rowIndex, col: colIndex, value };
      const existing = valueMap.get(normalized);
      if (existing) {
        existing.push(entry);
      } else {
        valueMap.set(normalized, [entry]);
      }
    });
  });

  const uniqueValues = Array.from(valueMap.keys());
  const fuse = new Fuse(uniqueValues, {
    includeScore: false,
    threshold: 0.3,
    ignoreLocation: true,
    minMatchCharLength: 1,
  });
  return {
    valueMap,
    uniqueValues,
    fuse,
    totalCells,
    rowCount,
    colCount,
  };
}

export function searchNumericIndex(index: NumericIndex, query: string) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [] as CellCoord[];
  }

  const terms = normalizedQuery.split(/[\s,]+/).filter(Boolean);
  if (terms.length === 0) {
    return [] as CellCoord[];
  }

  const matchSet = new Map<string, CellCoord>();
  const valueMap = index.valueMap;

  terms.forEach((term) => {
    const termLower = term.toLowerCase();
    const exactMatches = valueMap.get(term);
    if (exactMatches) {
      exactMatches.forEach((match) => {
        matchSet.set(`${match.row}:${match.col}`, match);
      });
    }

    const fuzzyResults = index.fuse.search(termLower);
    fuzzyResults.forEach((result) => {
      const partialMatches = valueMap.get(result.item) ?? [];
      partialMatches.forEach((match) => {
        matchSet.set(`${match.row}:${match.col}`, match);
      });
    });
  });

  return Array.from(matchSet.values()).sort((a, b) => {
    if (a.row === b.row) {
      return a.col - b.col;
    }
    return a.row - b.row;
  });
}
