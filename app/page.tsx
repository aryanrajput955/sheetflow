import ErrorBoundary from "@/components/error-boundary";
import SpreadsheetDashboard from "@/components/spreadsheet-dashboard";

export default function Home() {
  return (
    <ErrorBoundary>
      <SpreadsheetDashboard />
    </ErrorBoundary>
  );
}
