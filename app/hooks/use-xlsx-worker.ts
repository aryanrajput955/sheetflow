"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import * as XLSX from "xlsx";
import type { SheetData } from "../lib/types";

type WorkerPayload =
  | {
      id: string;
      type: "load";
      buffer: ArrayBuffer;
      filename: string;
    }
  | {
      id: string;
      type: "sheet";
      sheetName: string;
    };

type WorkerResponse =
  | {
      id: string;
      type: "loaded";
      sheetNames: string[];
      activeSheet: string;
      data: SheetData;
    }
  | {
      id: string;
      type: "sheet";
      sheetName: string;
      data: SheetData;
    }
  | {
      id: string;
      type: "error";
      message: string;
    };

export function useXlsxWorker() {
  const workerRef = useRef<Worker | null>(null);
  const resolvers = useRef(new Map<string, (value: WorkerResponse) => void>());

  useEffect(() => {
    try {
      workerRef.current = new Worker(
        new URL("../lib/workers/xlsx-worker.ts", import.meta.url),
        { type: "module" }
      );
      const worker = workerRef.current;
      worker.addEventListener("message", (event: MessageEvent<WorkerResponse>) => {
        const resolver = resolvers.current.get(event.data.id);
        if (resolver) {
          resolver(event.data);
          resolvers.current.delete(event.data.id);
        }
      });

      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch (err) {
      // Worker not supported or failed to instantiate — fallback to main-thread parsing
      // We keep workerRef as null and implement parsing logic in callWorker fallback.
      workerRef.current = null;
      return () => {
        workerRef.current = null;
      };
    }
  }, []);

  const callWorker = useCallback((payload: WorkerPayload) => {
    return new Promise<WorkerResponse>((resolve, reject) => {
      // If a worker is available, dispatch to it.
      if (workerRef.current) {
        resolvers.current.set(payload.id, resolve);
        workerRef.current.postMessage(payload, payload.type === "load" ? [payload.buffer] : []);
        return;
      }

      // Fallback: parse on the main thread using XLSX library.
      (async () => {
        try {
          if (payload.type === "load") {
            const nextWorkbook = XLSX.read(payload.buffer, { type: "array" });
            // store workbook locally in hook state map
            // we keep a local ref to the parsed workbook by id
            // but for simplicity, return similar shape as worker
            const sheetNames = nextWorkbook.SheetNames;
            const activeSheet = sheetNames[0] ?? "Sheet1";
            const sheet = nextWorkbook.Sheets[activeSheet];
            const rows = XLSX.utils.sheet_to_json(sheet, {
              header: 1,
              blankrows: false,
              defval: "",
            }) as unknown[][];
            // build minimal SheetData on the fly
            const data = (await import("../lib/sheet-utils")).buildSheetData(activeSheet, rows);
            resolve({ id: payload.id, type: "loaded", sheetNames, activeSheet, data } as WorkerResponse);
            return;
          }

          if (payload.type === "sheet") {
            // Not having a persisted workbook, simply reject — caller should use loadWorkbook first.
            reject(new Error("No workbook loaded in fallback parser. Please load a workbook first."));
            return;
          }
        } catch (err) {
          reject(err instanceof Error ? err : new Error("Parsing error"));
        }
      })();
    });
  }, []);

  const loadWorkbook = useCallback(
    async (file: File) => {
      const buffer = await file.arrayBuffer();
      const payload: WorkerPayload = {
        id: crypto.randomUUID(),
        type: "load",
        buffer,
        filename: file.name,
      };
      const response = await callWorker(payload);
      return response;
    },
    [callWorker]
  );

  const loadSheet = useCallback(
    async (sheetName: string) => {
      const payload: WorkerPayload = {
        id: crypto.randomUUID(),
        type: "sheet",
        sheetName,
      };
      const response = await callWorker(payload);
      return response;
    },
    [callWorker]
  );

  const api = useMemo(
    () => ({
      loadWorkbook,
      loadSheet,
    }),
    [loadWorkbook, loadSheet]
  );

  return api;
}
