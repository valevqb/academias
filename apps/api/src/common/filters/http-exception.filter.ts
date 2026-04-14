import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";

function normalizeHttpExceptionMessage(
  exception: HttpException,
): string | string[] {
  const res = exception.getResponse();
  if (typeof res === "string") {
    return res;
  }
  if (res !== null && typeof res === "object" && "message" in res) {
    const m = (res as { message: unknown }).message;
    if (typeof m === "string" && m.trim() !== "") {
      return m;
    }
    if (Array.isArray(m)) {
      const strings = m.filter((x): x is string => typeof x === "string");
      if (strings.length > 0) {
        return strings;
      }
    }
  }
  return exception.message;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? normalizeHttpExceptionMessage(exception)
        : "Internal server error";

    if (!(exception instanceof HttpException)) {
      const trace =
        exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(trace);
    }

    const errorLabel =
      status === HttpStatus.INTERNAL_SERVER_ERROR
        ? "Internal Server Error"
        : (HttpStatus[status] as string | undefined) ?? "Error";

    response.status(status).json({
      statusCode: status,
      message,
      error: errorLabel,
    });
  }
}
