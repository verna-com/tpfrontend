import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import type { Request, Response } from "express";

/** RFC 9457 problem details, as the frontend ApiError expects them. */
export interface ProblemBody {
  type?: string;
  title: string;
  status: number;
  code?: string;
  detail?: string;
  correlationId: string;
  fieldErrors?: Record<string, string>;
}

export class ProblemError extends Error {
  constructor(
    public readonly status: number,
    public readonly title: string,
    public readonly code?: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(title);
    this.name = "ProblemError";
  }
}

export const notFound = (title: string) =>
  new ProblemError(HttpStatus.NOT_FOUND, title, "NOT_FOUND");
export const conflict = (title: string) =>
  new ProblemError(HttpStatus.CONFLICT, title, "CONFLICT");
export const badRequest = (title: string, fieldErrors?: Record<string, string>) =>
  new ProblemError(HttpStatus.BAD_REQUEST, title, "BAD_REQUEST", fieldErrors);
export const unprocessable = (
  title: string,
  fieldErrors?: Record<string, string>,
) => new ProblemError(HttpStatus.UNPROCESSABLE_ENTITY, title, "UNPROCESSABLE", fieldErrors);

@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger("ProblemFilter");

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const correlationId =
      (request.headers["x-correlation-id"] as string | undefined) ?? "-";

    let body: ProblemBody;
    if (exception instanceof ProblemError) {
      body = {
        type: "about:blank",
        title: exception.title,
        status: exception.status,
        code: exception.code,
        detail: exception.message,
        correlationId,
        ...(exception.fieldErrors ? { fieldErrors: exception.fieldErrors } : {}),
      };
    } else if (exception instanceof HttpException) {
      const status = exception.getStatus();
      body = {
        type: "about:blank",
        title: exception.message,
        status,
        detail: exception.message,
        correlationId,
      };
    } else if (exception instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of exception.issues) {
        const key = issue.path.join(".") || "body";
        fieldErrors[key] = issue.message;
      }
      body = {
        type: "about:blank",
        title: "Validation failed",
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        code: "VALIDATION",
        detail: issueSummary(exception),
        correlationId,
        fieldErrors,
      };
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === "P2025") {
        body = {
          type: "about:blank",
          title: "Record not found in the current organization scope.",
          status: HttpStatus.NOT_FOUND,
          code: "NOT_FOUND",
          detail: "Record not found in the current organization scope.",
          correlationId,
        };
      } else if (exception.code === "P2002") {
        body = {
          type: "about:blank",
          title: "Record already exists.",
          status: HttpStatus.CONFLICT,
          code: "CONFLICT",
          detail: "Record already exists.",
          correlationId,
        };
      } else {
        body = this.internal(correlationId, exception);
      }
    } else if (exception instanceof Error) {
      // The mock services throw plain Error with user-facing messages; map the
      // known ones to their HTTP status and keep the message text (parity).
      const message = exception.message;
      if (/not found in the current organization scope|not found$/i.test(message))
        body = { title: message, status: HttpStatus.NOT_FOUND, code: "NOT_FOUND", detail: message, correlationId };
      else if (/already exists/i.test(message))
        body = { title: message, status: HttpStatus.CONFLICT, code: "CONFLICT", detail: message, correlationId };
      else if (/outside the current organization scope|not permitted|not configured|required/i.test(message))
        body = { title: message, status: HttpStatus.UNPROCESSABLE_ENTITY, code: "UNPROCESSABLE", detail: message, correlationId };
      else
        body = { title: message, status: HttpStatus.BAD_REQUEST, code: "BAD_REQUEST", detail: message, correlationId };
    } else {
      body = this.internal(correlationId, exception);
    }

    response.status(body.status).json(body);
  }

  private internal(correlationId: string, exception: unknown): ProblemBody {
    this.logger.error("Unhandled error", exception instanceof Error ? exception.stack : String(exception));
    return {
      type: "about:blank",
      title: "Internal server error",
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: "INTERNAL",
      detail: "Internal server error",
      correlationId,
    };
  }
}

function issueSummary(error: ZodError): string {
  return error.issues
    .slice(0, 3)
    .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
    .join("; ");
}
