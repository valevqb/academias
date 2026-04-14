import { isAxiosError } from "axios";

export function getAxiosErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as { message?: unknown } | undefined;
    const msg = data?.message;
    if (typeof msg === "string" && msg.trim() !== "") {
      return msg;
    }
    if (Array.isArray(msg)) {
      return msg.filter((m) => typeof m === "string").join(", ");
    }
    if (error.message !== "") {
      return error.message;
    }
  }
  if (error instanceof Error && error.message !== "") {
    return error.message;
  }
  return fallback;
}
