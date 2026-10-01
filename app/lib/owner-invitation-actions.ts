"use server";

import crypto from "crypto";
import { sql } from "@/app/lib/db";
import { requireRole } from "@/app/lib/require-auth";
import { revalidatePath } from "next/cache";

export async function createClubOwnerInvitation(
  formData: FormData
) {
  console.log("1. CREATE INVITATION STARTED");

  const session = await requireRole(["HEAD"]);

  console.log("2. HEAD AUTHENTICATED");
  console.log("HEAD ID:", session.id);

  const name = formData
    .get("name")
    ?.toString()
    .trim();

  const email = formData
    .get("email")
    ?.toString()
    .trim()
    .toLowerCase();

  console.log("3. FORM DATA:", {
    name,
    email,
  });

  if (!name) {
    throw new Error("Owner name is required.");
  }

  if (!email) {
    throw new Error("Owner email is required.");
  }

  console.log("4. CHECKING EXISTING USER");

  const existingUser = await sql`
    SELECT id, role
    FROM users
    WHERE LOWER(email) = ${email}
    LIMIT 1
  `;

  console.log(
    "5. EXISTING USER RESULT:",
    existingUser
  );

  if (existingUser.length > 0) {
    throw new Error(
      "An account with this email already exists."
    );
  }

  console.log(
    "6. CHECKING EXISTING INVITATION"
  );

  const existingInvitation = await sql`
    SELECT id
    FROM club_owner_invitations
    WHERE LOWER(email) = ${email}
      AND accepted_at IS NULL
      AND expires_at > CURRENT_TIMESTAMP
    LIMIT 1
  `;

  console.log(
    "7. EXISTING INVITATION RESULT:",
    existingInvitation
  );

  if (existingInvitation.length > 0) {
    throw new Error(
      "A valid invitation already exists for this email."
    );
  }

  console.log("8. GENERATING TOKEN");

  const token = crypto
    .randomBytes(32)
    .toString("hex");

  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const expiresAt = new Date(
    Date.now() + 48 * 60 * 60 * 1000
  );

  console.log("9. INSERTING INVITATION");

  await sql`
    INSERT INTO club_owner_invitations (
      invited_by,
      name,
      email,
      token_hash,
      expires_at
    )
    VALUES (
      ${session.id},
      ${name},
      ${email},
      ${tokenHash},
      ${expiresAt}
    )
  `;

  console.log("10. INVITATION INSERTED");

  revalidatePath("/head/club-owners");

  console.log("11. PATH REVALIDATED");

  return {
    success: true,
    token,
  };
}