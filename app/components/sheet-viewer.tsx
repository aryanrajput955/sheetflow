"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Copy, Pin } from "lucide-react";
import type { CellCoord, SheetData } from "@/lib/types";
import { toColumnName } from "@/lib/sheet-utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const ROW_HEADER_WIDTH = 72;
const CELL_WIDTH = 140;
const BASE_ROW_HEIGHT = 36;

type SheetViewerProps = {
  sheet: SheetData;
  matches: CellCoord[];
  activeMatchIndex: number;
  onActiveMatchChange: (index: number) => void;
  selectedCell: CellCoord | null;
  onSelectCell: (cell: CellCoord) => void;
  zoom: number;
  pinnedColumns: number[];
  onTogglePinColumn: (colIndex: number) => void;
  visibleRows: number[];
  visibleRowIndexMap: Map<number, number>;
};

export default function SheetViewer({
  sheet,
  matches,
  activeMatchIndex,
  onActiveMatchChange,
  selectedCell,
  onSelectCell,
  zoom,
  pinnedColumns,
  onTogglePinColumn,
  visibleRows,
  visibleRowIndexMap,
}: SheetViewerProps) {
  const [hoveredCell, setHoveredCell] = useState<CellCoord | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const rowHeight = BASE_ROW_HEIGHT * zoom;
  const tableRows = useMemo(
    () => visibleRows.map((rowIndex) => ({ rowIndex, values: sheet.rows[rowIndex] ?? [] })),
    [sheet.rows, visibleRows]
  );

  const columns = useMemo<ColumnDef<{ rowIndex: number; values: string[] }>[]>(() => {
    const dataColumns: ColumnDef<{ rowIndex: number; values: string[] }>[] = Array.from(
      { length: sheet.colCount },
      (_, index) => ({
        id: `col_${index}`,
        accessorFn: (row) => row.values[index] ?? "",
        header: toColumnName(index),
        meta: { colIndex: index },
        cell: (info) => info.getValue(),
      })
    );

    return [
      {
        id: "rowIndex",
        header: "#",
        accessorFn: (row) => String(row.rowIndex + 1),
        cell: (info) => info.getValue(),
        meta: { colIndex: -1 },
      },
      ...dataColumns,
    ];
  }, [sheet.colCount]);

  const table = useReactTable({
    data: tableRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const rowVirtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => rowHeight,
    overscan: 14,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  const matchLookup = useMemo(() => {
    const set = new Set<string>();
    matches.forEach((match) => set.add(`${match.row}:${match.col}`));
    return set;
  }, [matches]);

  const activeMatch = matches[activeMatchIndex];

  const scrollCellIntoView = (rowIndex: number, colIndex: number, shouldScrollHorizontally = true) => {
    const visibleIndex = visibleRowIndexMap.get(rowIndex);
    if (visibleIndex === undefined) {
      return;
    }

    const container = containerRef.current;
    container?.focus();

    rowVirtualizer.scrollToIndex(visibleIndex, { align: "center" });

    if (!shouldScrollHorizontally) {
      return;
    }

    if (!container) {
      return;
    }

    window.requestAnimationFrame(() => {
      const columnCenter = ROW_HEADER_WIDTH + colIndex * CELL_WIDTH + CELL_WIDTH / 2;
      const targetLeft = Math.max(0, columnCenter - container.clientWidth / 2);
      const maxLeft = Math.max(0, container.scrollWidth - container.clientWidth);

      container.scrollTo({
        left: Math.min(targetLeft, maxLeft),
        behavior: "smooth",
      });
    });
  };

  useEffect(() => {
    rowVirtualizer.measure();
  }, [rowHeight, rowVirtualizer]);

  useEffect(() => {
    if (!activeMatch) {
      return;
    }
    scrollCellIntoView(activeMatch.row, activeMatch.col, !pinnedColumns.includes(activeMatch.col));
  }, [activeMatch, pinnedColumns, rowVirtualizer, visibleRowIndexMap]);

  useEffect(() => {
    if (!selectedCell) {
      return;
    }
    scrollCellIntoView(selectedCell.row, selectedCell.col);
  }, [selectedCell, rowVirtualizer, visibleRowIndexMap]);

  const gridTemplateColumns = `${ROW_HEADER_WIDTH}px repeat(${sheet.colCount}, ${CELL_WIDTH}px)`;
  const pinnedSet = new Set(pinnedColumns);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!selectedCell) {
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const nextIndex = event.shiftKey ? activeMatchIndex - 1 : activeMatchIndex + 1;
      const normalized = (nextIndex + matches.length) % Math.max(matches.length, 1);
      onActiveMatchChange(normalized);
      return;
    }

    const moves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const delta = moves[event.key];

    if (!delta) {
      return;
    }
    event.preventDefault();
    const [rowDelta, colDelta] = delta;
    const nextRow = Math.min(Math.max(0, selectedCell.row + rowDelta), sheet.rowCount - 1);
    const nextCol = Math.min(Math.max(0, selectedCell.col + colDelta), sheet.colCount - 1);
    onSelectCell({ row: nextRow, col: nextCol, value: sheet.rows[nextRow]?.[nextCol] ?? "" });
  };

  const rowHeader = table.getHeaderGroups()[0]?.headers[0];
  const dataHeaders = table.getHeaderGroups()[0]?.headers.slice(1) ?? [];

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>Rows: {sheet.rowCount}</span>
        <span>Columns: {sheet.colCount}</span>
        {selectedCell ? (
          <span>
            Cell: {toColumnName(selectedCell.col)}{selectedCell.row + 1}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (selectedCell) {
              navigator.clipboard.writeText(selectedCell.value);
            }
          }}
          disabled={!selectedCell}
        >
          <Copy className="h-4 w-4" />
          Copy cell
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (selectedCell) {
              onTogglePinColumn(selectedCell.col);
            }
          }}
          disabled={!selectedCell}
        >
          <Pin className="h-4 w-4" />
          Toggle pin
        </Button>
      </div>

      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        role="grid"
        className="relative h-140 overflow-auto rounded-3xl border border-border bg-card/90 focus:outline-none focus:ring-2 focus:ring-ring"
        style={{ scrollbarGutter: "stable" }}
      >
        <div className="sticky top-0 z-30 grid items-center border-b border-border bg-card/95 text-xs font-semibold text-muted-foreground"
          style={{ gridTemplateColumns }}
        >
          <div
            className="sticky left-0 z-40 flex h-10 items-center justify-center border-r border-border bg-card"
            style={{ width: ROW_HEADER_WIDTH }}
          >
            {rowHeader ? flexRender(rowHeader.column.columnDef.header, rowHeader.getContext()) : "#"}
          </div>
          {dataHeaders.map((header) => (
            <div key={header.id} className="flex h-10 items-center justify-center border-r border-border">
              {flexRender(header.column.columnDef.header, header.getContext())}
            </div>
          ))}
        </div>

        <div style={{ height: totalSize, position: "relative" }}>
          {virtualRows.map((virtualRow) => {
            const row = table.getRowModel().rows[virtualRow.index];
            if (!row) {
              return null;
            }
            const isOdd = row.original.rowIndex % 2 === 1;
            return (
              <div
                key={row.id}
                role="row"
                className={cn(
                  "absolute left-0 right-0 grid items-center text-sm",
                  isOdd && "bg-muted/30"
                )}
                style={{
                  transform: `translateY(${virtualRow.start}px)`,
                  height: rowHeight,
                  gridTemplateColumns,
                }}
              >
                {row.getVisibleCells().map((cell) => {
                  const colIndex = (cell.column.columnDef.meta as { colIndex: number } | undefined)?.colIndex ?? -1;
                  const isRowIndex = colIndex === -1;
                  const rowIndex = row.original.rowIndex;
                  const value = String(cell.getValue() ?? "");
                  const cellCoord = { row: rowIndex, col: colIndex, value };
                  const matchKey = `${rowIndex}:${colIndex}`;
                  const isMatch = matchLookup.has(matchKey);
                  const isActive = activeMatch?.row === rowIndex && activeMatch?.col === colIndex;
                  const isSelected = selectedCell?.row === rowIndex && selectedCell?.col === colIndex;
                  const isHovered = hoveredCell?.row === rowIndex || hoveredCell?.col === colIndex;
                  const isPinned = pinnedSet.has(colIndex);

                  const leftOffset = isPinned
                    ? ROW_HEADER_WIDTH + pinnedColumns.indexOf(colIndex) * CELL_WIDTH
                    : undefined;

                  return (
                    <div
                      key={cell.id}
                      role="gridcell"
                      onMouseEnter={() => setHoveredCell(cellCoord)}
                      onMouseLeave={() => setHoveredCell(null)}
                      onClick={() => {
                        if (!isRowIndex) {
                          onSelectCell(cellCoord);
                        }
                      }}
                      className={cn(
                        "flex h-full items-center border-r border-border px-3 transition",
                        isRowIndex && "sticky left-0 z-20 justify-center bg-card font-semibold",
                        isPinned && !isRowIndex && "sticky z-10 bg-card",
                        isHovered && "bg-muted",
                        isMatch && "bg-accent/60",
                        isActive && "glow-ring bg-accent",
                        isSelected && "ring-2 ring-ring"
                      )}
                      style={
                        isPinned && !isRowIndex
                          ? { left: leftOffset }
                          : isRowIndex
                          ? { left: 0, width: ROW_HEADER_WIDTH }
                          : undefined
                      }
                    >
                      <span className={cn("truncate", isRowIndex && "text-xs")}>{value}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
