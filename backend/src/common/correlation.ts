import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

/** Echoes or creates the X-Correlation-Id and always returns it on the response. */
export function correlationMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  const correlationId = (request.headers["x-correlation-id"] as
    | string
    | undefined) ?? randomUUID();
  response.setHeader("X-Correlation-Id", correlationId);
  next();
}
