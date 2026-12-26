import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

// Next.js dev reloads modules on every save; reuse one Pool so connections don't pile up.
const g = globalThis as unknown as { pool?: pg.Pool };
export const pool = g.pool ?? new pg.Pool({ connectionString: process.env.DATABASE_URL });
if (process.env.NODE_ENV !== "production") g.pool = pool;

export const db = drizzle(pool, { schema });
