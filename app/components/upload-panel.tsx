"use client";

import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

type UploadPanelProps = {
  onFileUpload: (file: File) => void;
  onCsvImport: (csvText: string) => void;
  onLoadSample: () => void;
  loading: boolean;
  progress: number;
  error: string | null;
};

export default function UploadPanel({
  onFileUpload,
  onCsvImport,
  onLoadSample,
  loading,
  progress,
  error,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [csvText, setCsvText] = useState("");

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const file = event.dataTransfer.files[0];
      if (file) {
        onFileUpload(file);
      }
    },
    [onFileUpload]
  );

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        onFileUpload(file);
      }
    },
    [onFileUpload]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-3xl border border-border bg-card/80 p-6 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Upload your data</h2>
          <p className="text-sm text-muted-foreground">
            Drag Excel files or import CSV data in seconds.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onLoadSample}>
          Load sample
        </Button>
      </div>

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className="mt-4 rounded-3xl border border-dashed border-border bg-muted/60 p-6 text-center"
      >
        <div className="flex flex-col items-center gap-3">
          <UploadCloud className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="text-sm font-semibold">Drop .xlsx, .xls, or .csv</p>
            <p className="text-xs text-muted-foreground">
              The parser will detect multiple sheets automatically.
            </p>
          </div>
          <Button variant="accent" size="sm" onClick={() => inputRef.current?.click()}>
            <FileSpreadsheet className="h-4 w-4" />
            Browse files
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Parsing workbook</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-6 space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Paste CSV
          </p>
          <Textarea
            value={csvText}
            onChange={(event) => setCsvText(event.target.value)}
            placeholder="Paste CSV export content"
            className="min-h-35"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => onCsvImport(csvText)}
            disabled={!csvText.trim()}
          >
            Import CSV text
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
