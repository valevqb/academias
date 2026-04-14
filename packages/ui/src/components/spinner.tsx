import type { SVGAttributes } from "react";
import { forwardRef } from "react";

import { cn } from "../lib/cn";

export interface ISpinnerProps extends SVGAttributes<SVGSVGElement> {
  /** Diámetro visual aproximado en píxeles (clases Tailwind). */
  size?: "sm" | "md" | "lg";
}

const sizeClasses: Record<NonNullable<ISpinnerProps["size"]>, string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-8 w-8",
};

export const Spinner = forwardRef<SVGSVGElement, ISpinnerProps>(
  ({ className, size = "md", role = "status", "aria-label": ariaLabel, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        role={role}
        aria-label={ariaLabel ?? "Cargando"}
        className={cn("animate-spin text-current", sizeClasses[size], className)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    );
  },
);

Spinner.displayName = "Spinner";
