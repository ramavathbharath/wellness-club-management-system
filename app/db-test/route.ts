import { sql } from "@/app/lib/db";

export async function GET() {
  const result = await sql`SELECT NOW()`;

  return Response.json({
    message: "Database connected successfully!",
    time: result[0].now,
  });
}