/** API origin; empty in development, where the Vite proxy forwards /api to the NestJS app. */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/** Long enough for a slow connection to upload a 5 MB file and get the report back. */
export const REQUEST_TIMEOUT_MS = 60_000;
