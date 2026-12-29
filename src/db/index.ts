import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "@neondatabase/serverless";
import * as schema from "./schema";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  idleTimeoutMillis: 5000,
  connectionTimeoutMillis: 10000,
});
// The pool evicts disconnected idle clients. Don't let an unhandled
// EventEmitter error terminate unrelated requests on the same instance.
pool.on("error", (err: Error) =>
  console.error("Idle database connection closed", err.name),
);
export const db = drizzle(pool, { schema });
