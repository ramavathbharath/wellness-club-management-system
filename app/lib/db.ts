import postgres from "postgres";

const databaseUrl = process.env.POSTGRES_URL;

if (!databaseUrl) {
  throw new Error("POSTGRES_URL is not configured.");
}

export const sql = postgres(databaseUrl, {
  ssl: "require",
  prepare: false,
  max: 5,
  idle_timeout: 20,
  connect_timeout: 10,
});