import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

type DbClient = ReturnType<typeof drizzle<typeof schema>>;

function createDb(): DbClient {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
  }
  const sql = neon(process.env.DATABASE_URL);
  return drizzle(sql, { schema });
}

// Lazily construct the client on first real use rather than at import time,
// so builds (and module graphs) don't require DATABASE_URL to be present —
// only actual requests at runtime do.
let _db: DbClient | undefined;

export const db: DbClient = new Proxy({} as DbClient, {
  get(_target, prop, receiver) {
    if (!_db) _db = createDb();
    return Reflect.get(_db as object, prop, receiver);
  },
});
