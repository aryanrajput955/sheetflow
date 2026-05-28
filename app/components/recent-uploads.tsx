"use client";

import { Clock } from "lucide-react";
import type { UploadMeta } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type RecentUploadsProps = {
  uploads: UploadMeta[];
  onSelect?: (upload: UploadMeta) => void;
};

export default function RecentUploads({ uploads, onSelect }: RecentUploadsProps) {
  return (
    <Card className="bg-card/80">
      <CardHeader>
        <CardTitle>Recent Uploads</CardTitle>
      </CardHeader>
      <CardContent>
        {uploads.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent uploads.</p>
        ) : (
          <div className="space-y-3">
            {uploads.map((upload) => (
              <button
                key={upload.id}
                type="button"
                onClick={() => onSelect?.(upload)}
                className="flex w-full items-center justify-between rounded-2xl border border-border bg-muted/60 px-3 py-2 text-left text-sm transition hover:bg-muted"
              >
                <div>
                  <p className="font-medium">{upload.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {upload.rows} rows · {upload.cols} columns
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {new Date(upload.importedAt).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
