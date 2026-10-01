import { requireAuth } from "./require-auth";
import { redirect } from "next/navigation";

type Role = "HEAD" | "CLUB_OWNER" | "MEMBER";

export async function requireRole(
  allowedRoles: Role[]
) {
  const session = await requireAuth();

  const userRole = session.role as Role;

  if (!allowedRoles.includes(userRole)) {
    redirect("/");
  }

  return session;
}