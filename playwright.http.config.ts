import { createConfig } from "./playwright.config";

/** The full e2e suite against the live NestJS backend (Phase 5 exit gate). */
export default createConfig("http");
