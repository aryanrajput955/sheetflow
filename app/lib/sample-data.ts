import type { SheetData } from "./types";

export const sampleSheet: SheetData = {
  name: "Sample Metrics",
  rows: Array.from({ length: 120 }, (_, rowIndex) =>
    Array.from({ length: 16 }, (_, colIndex) => {
      const base = (rowIndex + 1) * (colIndex + 3);
      const value = Math.round(base + Math.sin(rowIndex) * 12 + colIndex * 4);
      return String(value);
    })
  ),
  rowCount: 120,
  colCount: 16,
};
