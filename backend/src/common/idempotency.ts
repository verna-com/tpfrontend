import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { EMPTY, Observable, tap } from "rxjs";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Idempotency-Key support (plan Phase 4): unsafe requests carrying an
 * Idempotency-Key header have their response stored; a retry with the same key
 * replays the stored response instead of executing the operation twice.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const method = (request.method ?? "GET").toUpperCase();
    const key = request.headers["idempotency-key"] as string | undefined;
    if (!key || ["GET", "HEAD", "OPTIONS"].includes(method)) {
      return next.handle();
    }

    const record = await this.prisma.idempotencyRecord
      .findUnique({ where: { key } })
      .catch(() => null);
    if (record) {
      response
        .status(record.status)
        .setHeader("X-Idempotency-Replay", "true")
        .json(record.response);
      return EMPTY;
    }

    const requestId = (request.headers["x-correlation-id"] as string) ?? key;
    return next.handle().pipe(
      tap(async (data) => {
        if (response.statusCode >= 400) return; // errors are safe to re-run
        await this.prisma.idempotencyRecord
          .create({
            data: {
              key,
              requestId,
              status: response.statusCode,
              response: (data ?? null) as object,
            },
          })
          .catch(() => undefined);
      }),
    );
  }
}
