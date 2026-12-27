import { Pool } from "pg";
const cache = globalThis as typeof globalThis & { businessPool?: Pool };
export function configured() {
  if (!process.env.DATABASE_URL && process.env.NODE_ENV === "production" && process.env.BUSINESS_OS_DEMO !== "1")
    throw Error("DATABASE_URL required in production");
  return Boolean(process.env.DATABASE_URL);
}
export function pool() {
  if (!configured()) throw Error("Missing DATABASE_URL");
  return cache.businessPool ??= new Pool({
    connectionString: process.env.DATABASE_URL, max: 6, connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
  });
}
