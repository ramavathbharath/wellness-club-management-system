import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/session";

export async function requireAuth() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireRole(
  allowedRoles: string[]
) {
  const session = await requireAuth();

  if (!allowedRoles.includes(session.role)) {
    redirect("/");
  }

  return session;
}