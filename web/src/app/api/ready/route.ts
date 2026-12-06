import { env } from "@/lib/config/env";
import { db } from "@/lib/db";

export async function GET() {
  try {
    env();
    // An empty user table is valid. A missing table or an unreachable database is not.
    await db.user.findFirst({ select: { id: true } });
    return Response.json({ status: "ready" });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
