import * as XLSX from "xlsx";
import type { SheetData } from "./types";

export function toColumnName(index: number) {
  let name = "";
  let current = index + 1;
  while (current > 0) {
    const remainder = (current - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    current = Math.floor((current - 1) / 26);
  }
  return name;
}

export function normalizeGrid(rows: unknown[][]) {
  const maxCols = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const normalized = rows.map((row) =>
    Array.from({ length: maxCols }, (_, index) => {
      const value = row[index];
      if (value === undefined || value === null) {
        return "";
      }
      return String(value);
    })
  );
  return { normalized, maxCols };
}

export function buildSheetData(name: string, rows: unknown[][]): SheetData {
  const { normalized, maxCols } = normalizeGrid(rows);
  return {
    name,
    rows: normalized,
    rowCount: normalized.length,
    colCount: maxCols,
  };
}

export function parseCsvText(name: string, csvText: string): SheetData {
  const workbook = XLSX.read(csvText, { type: "string" });
  const sheetName = workbook.SheetNames[0] ?? name;
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  }) as unknown[][];
  return buildSheetData(name, rows);
}
