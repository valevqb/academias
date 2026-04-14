import type { HTMLAttributes, ReactNode } from "react";
import { forwardRef } from "react";

import { cn } from "../lib/cn";

export interface IEmptyStateProps extends HTMLAttributes<HTMLDivElement> {
  /** Ilustración o icono encima del texto. */
  illustration?: ReactNode;
  title: string;
  description?: string;
}

function DefaultIllustration(): ReactNode {
  return (
    <svg
      className="mx-auto h-32 w-32 text-slate-300 dark:text-slate-600"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 200 160"
      aria-hidden
    >
      <rect width="200" height="160" rx="12" fill="currentColor" opacity="0.15" />
      <path
        fill="currentColor"
        opacity="0.35"
        d="M60 52h80v8H60zm0 24h56v8H60zm0 24h72v8H60zM52 100c0-13.255 10.745-24 24-24s24 10.745 24 24"
      />
      <circle cx="76" cy="64" r="12" fill="currentColor" opacity="0.4" />
    </svg>
  );
}

export const EmptyState = forwardRef<HTMLDivElement, IEmptyStateProps>(
  ({ className, illustration, title, description, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="status"
        aria-live="polite"
        className={cn("flex flex-col items-center justify-center px-4 py-12 text-center", className)}
        {...props}
      >
        <div className="mb-4 shrink-0">{illustration ?? <DefaultIllustration />}</div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        {description ? (
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
    );
  },
);

EmptyState.displayName = "EmptyState";
