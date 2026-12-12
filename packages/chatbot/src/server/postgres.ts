import pg, { type Pool } from "pg";

export const createPostgresPool = (connectionString: string): Pool => {
  const pool = new pg.Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 5_000,
    allowExitOnIdle: true,
  });
  pool.on("error", (error) => {
    console.error("[arkhe] Idle PostgreSQL connection failed", error.message);
  });
  return pool;
};
