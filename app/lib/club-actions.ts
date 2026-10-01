"use server";

import { sql } from "@/app/lib/db";
import { requireRole } from "@/app/lib/require-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function registerNewClub(formData: FormData) {
  const session = await requireRole(["CLUB_OWNER"]);

  const existingClub = await sql`
    SELECT id, name, status
    FROM clubs
    WHERE owner_id = ${session.id}
    LIMIT 1
  `;

  if (existingClub.length > 0) {
    throw new Error(
      "You already own a club. A Club Owner can create only one club."
    );
  }

  const existingPendingRequest = await sql`
    SELECT id
    FROM club_registration_requests
    WHERE requested_by = ${session.id}
      AND status = 'PENDING'
    LIMIT 1
  `;

  if (existingPendingRequest.length > 0) {
    throw new Error(
      "You already have a pending club registration request."
    );
  }

  const clubName =
    formData.get("club_name")?.toString().trim();

  const address =
    formData.get("address")?.toString().trim();

  const city =
    formData.get("city")?.toString().trim();

  const state =
    formData.get("state")?.toString().trim();

  const contactNumber =
    formData.get("contact_number")?.toString().trim();

  const description =
    formData.get("description")?.toString().trim();

  const sponsorMemberId =
    formData.get("sponsor_member_id")?.toString() || null;

  if (!clubName) {
    throw new Error("Club name is required.");
  }

  /*
   * A club owner can submit only one pending request
   * for the same proposed club name.
   */
  const existingRequest = await sql`
    SELECT id
    FROM club_registration_requests
    WHERE requested_by = ${session.id}
      AND LOWER(proposed_club_name) = LOWER(${clubName})
      AND status = 'PENDING'
    LIMIT 1
  `;

  if (existingRequest.length > 0) {
    throw new Error(
      "You already have a pending registration request for this club."
    );
  }

  /*
   * Validate sponsor if one was selected.
   */
  if (sponsorMemberId) {
    const sponsorResult = await sql`
      SELECT
        id,
        active
      FROM members
      WHERE id = ${sponsorMemberId}
      LIMIT 1
    `;

    const sponsor = sponsorResult[0];

    if (!sponsor) {
      throw new Error(
        "Selected sponsor does not exist."
      );
    }

    if (!sponsor.active) {
      throw new Error(
        "The selected sponsor is inactive."
      );
    }
  }

  /*
   * Create a pending request.
   *
   * IMPORTANT:
   * We do NOT create the actual club yet.
   */
  await sql`
    INSERT INTO club_registration_requests (
      requested_by,
      proposed_club_name,
      address,
      city,
      state,
      contact_number,
      description,
      sponsor_member_id,
      status
    )
    VALUES (
      ${session.id},
      ${clubName},
      ${address || null},
      ${city || null},
      ${state || null},
      ${contactNumber || null},
      ${description || null},
      ${sponsorMemberId},
      'PENDING'
    )
  `;

  revalidatePath("/club/register");
  revalidatePath("/");

  redirect("/club/register?submitted=true");
}