import { httpServices } from "@/services/adapters/http";
import type { Services } from "@/services/ports";

/**
 * The one place data is reached from. UI code reaches data only through hooks
 * that use this object, which talks to the HTTP API.
 */
export const services: Services = httpServices;
