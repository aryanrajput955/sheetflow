"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type SwitchProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "type"
> & {
  checked?: boolean;
  onCheckedChange?: (v: boolean) => void;
};

const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(({ className, checked, onCheckedChange, ...props }, ref) => {
  return (
    <label className={cn("inline-flex items-center", className)}>
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
        className="sr-only"
        {...props}
      />
      <span
        aria-hidden
        className={cn(
          "relative inline-block h-6 w-11 rounded-full border border-border bg-muted transition",
          checked ? "bg-primary" : "bg-muted"
        )}
      >
        <span
          className={cn(
            "absolute left-0 top-0 h-5 w-5 translate-x-0.5 transform rounded-full bg-card shadow-lg transition",
            checked ? "translate-x-5" : "translate-x-0.5"
          )}
        />
      </span>
    </label>
  );
});
Switch.displayName = "Switch";

export { Switch };
