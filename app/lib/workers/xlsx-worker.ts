import * as XLSX from "xlsx";
import { buildSheetData } from "../sheet-utils";

type WorkerRequest =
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
      data: ReturnType<typeof buildSheetData>;
    }
  | {
      id: string;
      type: "sheet";
      sheetName: string;
      data: ReturnType<typeof buildSheetData>;
    }
  | {
      id: string;
      type: "error";
      message: string;
    };

let workbook: XLSX.WorkBook | null = null;

type WorkerContext = {
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerRequest>) => void
  ) => void;
  postMessage: (message: WorkerResponse) => void;
};

const ctx = self as unknown as WorkerContext;

ctx.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  try {
    const { id, type } = event.data;
    if (type === "load") {
      const nextWorkbook = XLSX.read(event.data.buffer, { type: "array" });
      workbook = nextWorkbook;
      const sheetNames = nextWorkbook.SheetNames;
      const activeSheet = sheetNames[0] ?? "Sheet1";
      const sheet = nextWorkbook.Sheets[activeSheet];
      const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        blankrows: false,
        defval: "",
      }) as unknown[][];
      const data = buildSheetData(activeSheet, rows);
      const response: WorkerResponse = {
        id,
        type: "loaded",
        sheetNames,
        activeSheet,
        data,
      };
      ctx.postMessage(response);
      return;
    }

    if (type === "sheet") {
      if (!workbook) {
        ctx.postMessage({
          id,
          type: "error",
          message: "Workbook not loaded yet.",
        } as WorkerResponse);
        return;
      }
      const sheet = workbook.Sheets[event.data.sheetName];
      if (!sheet) {
        ctx.postMessage({
          id,
          type: "error",
          message: "Sheet not found in workbook.",
        } as WorkerResponse);
        return;
      }
      const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        blankrows: false,
        defval: "",
      }) as unknown[][];
      const data = buildSheetData(event.data.sheetName, rows);
      ctx.postMessage({
        id,
        type: "sheet",
        sheetName: event.data.sheetName,
        data,
      } as WorkerResponse);
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to parse workbook.";
    ctx.postMessage({
      id: event.data.id,
      type: "error",
      message,
    } as WorkerResponse);
  }
});
