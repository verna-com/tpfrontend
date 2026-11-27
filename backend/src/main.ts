import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { correlationMiddleware } from "./common/correlation";
import { ProblemFilter } from "./common/problem";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ["log", "warn", "error"],
  });
  // The frontend calls ${API_BASE_URL}/v1/... with API_BASE_URL ending in /api.
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.use(correlationMiddleware);
  app.useGlobalFilters(new ProblemFilter());
  const origins = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim());
  app.enableCors({ origin: origins, credentials: true });
  const port = Number(process.env.PORT ?? 8080);
  await app.listen(port, "0.0.0.0");
  console.log(`TP One API listening on http://localhost:${port}/api`);
}

void bootstrap();
