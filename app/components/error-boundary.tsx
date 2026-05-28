"use client";

import * as React from "react";

type Props = { children: React.ReactNode };

export default class ErrorBoundary extends React.Component<
  Props,
  { error: Error | null }
> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="m-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
          <h3 className="text-lg font-semibold">An error occurred</h3>
          <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap text-xs">{String(this.state.error.stack ?? this.state.error.message)}</pre>
        </div>
      );
    }
    return this.props.children as React.ReactElement;
  }
}
