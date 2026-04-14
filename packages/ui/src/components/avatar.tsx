import type { ImgHTMLAttributes } from "react";
import { forwardRef, useCallback, useState } from "react";

import { cn } from "../lib/cn";

export interface IAvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "children"> {
  /** Nombre para generar iniciales si la imagen falla o no hay `src`. */
  name: string;
  /** Tamaño del avatar. */
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
} as const;

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Avatar = forwardRef<HTMLDivElement, IAvatarProps>(
  ({ className, name, src, alt, size = "md", onError, ...imgProps }, ref) => {
    const [failed, setFailed] = useState(false);
    const showImage = Boolean(src) && !failed;

    const handleError = useCallback(
      (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
        setFailed(true);
        onError?.(e);
      },
      [onError],
    );

    const initials = getInitials(name);
    const label = alt ?? name;

    return (
      <div
        ref={ref}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-200 font-medium text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-900",
          sizeClasses[size],
          className,
        )}
        role="img"
        aria-label={label}
      >
        {showImage ? (
          <img
            src={src}
            alt={label}
            className="h-full w-full object-cover"
            onError={handleError}
            {...imgProps}
          />
        ) : (
          <span aria-hidden>{initials}</span>
        )}
      </div>
    );
  },
);

Avatar.displayName = "Avatar";
