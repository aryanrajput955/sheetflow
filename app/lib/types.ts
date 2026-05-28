export type CellCoord = {
  row: number;
  col: number;
  value: string;
};

export type SheetData = {
  name: string;
  rows: string[][];
  rowCount: number;
  colCount: number;
};

export type SearchResult = {
  query: string;
  matches: CellCoord[];
  durationMs: number;
  totalCells: number;
  uniqueValues: number;
};

export type UploadMeta = {
  id: string;
  name: string;
  rows: number;
  cols: number;
  importedAt: string;
  source: "file" | "csv" | "sample";
};
