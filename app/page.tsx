import { Suspense } from "react";
import ErrorBoundary from "@/components/error-boundary";
import SpreadsheetDashboard from "@/components/spreadsheet-dashboard";

export default function Home() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading dashboard...</div>}>
        <SpreadsheetDashboard />
      </Suspense>
    </ErrorBoundary>
  );
}
