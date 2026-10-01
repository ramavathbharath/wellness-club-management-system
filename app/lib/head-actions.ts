"use server";

import { sql } from "@/app/lib/db";
import { requireRole } from "@/app/lib/require-auth";
import { revalidatePath } from "next/cache";

export async function approveClubRegistration(
  requestId: string
) {
  const session = await requireRole(["HEAD"]);

  const existingOwnerClub = await sql`
    SELECT id, name
    FROM clubs
    WHERE owner_id = (
      SELECT requested_by
      FROM club_registration_requests
      WHERE id = ${requestId}
    )
    LIMIT 1
  `;

  if (existingOwnerClub.length > 0) {
    throw new Error(
      "This owner already has a club. A Club Owner can have only one club."
    );
  }

  const requests = await sql`
    SELECT
      id,
      requested_by,
      proposed_club_name,
      address,
      city,
      state,
      contact_number,
      description,
      sponsor_member_id,
      status
    FROM club_registration_requests
    WHERE id = ${requestId}
    LIMIT 1
  `;

  const request = requests[0];

  if (!request) {
    throw new Error(
      "Club registration request not found."
    );
  }

  if (request.status !== "PENDING") {
    throw new Error(
      "This registration request has already been reviewed."
    );
  }

  /*
   * Prevent the same owner from accidentally receiving
   * multiple active clubs through duplicate requests.
   *
   * We are NOT enforcing one-club-per-owner permanently.
   * This only prevents duplicate approval of the same
   * pending request.
   */
  const existingClub = await sql`
    SELECT id
    FROM clubs
    WHERE owner_id = ${request.requested_by}
      AND LOWER(name) = LOWER(${request.proposed_club_name})
    LIMIT 1
  `;

  if (existingClub.length > 0) {
    throw new Error(
      "A club with this owner and name already exists."
    );
  }

  /*
   * Generate a readable club code.
   *
   * Example:
   * WELLNESS-001
   * WELLNESS-002
   */
  const clubCountResult = await sql`
    SELECT COUNT(*)::int AS count
    FROM clubs
  `;

  const nextNumber =
    Number(clubCountResult[0]?.count ?? 0) + 1;

  const clubCode =
    `WELLNESS-${String(nextNumber).padStart(3, "0")}`;

  /*
   * Create the actual club only after HEAD approval.
   */
  const createdClubs = await sql`
    INSERT INTO clubs (
      name,
      club_code,
      owner_id,
      status
    )
    VALUES (
      ${request.proposed_club_name},
      ${clubCode},
      ${request.requested_by},
      'ACTIVE'
    )
    RETURNING id
  `;

  const newClub = createdClubs[0];

  if (!newClub) {
    throw new Error(
      "The new club could not be created."
    );
  }

  /*
   * Copy optional club information only if those columns
   * exist in the clubs table.
   *
   * For now the core approval creates the club identity.
   * Address/contact details will be connected after we
   * confirm the current clubs schema.
   */

  await sql`
    UPDATE club_registration_requests
    SET
      status = 'APPROVED',
      reviewed_by = ${session.id},
      reviewed_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${requestId}
  `;

  revalidatePath("/head/club-requests");
  revalidatePath("/club/register");
  revalidatePath("/");

  return {
    success: true,
    clubId: newClub.id,
    clubCode,
  };
}

export async function rejectClubRegistration(
  requestId: string,
  rejectionReason: string
) {
  const session = await requireRole(["HEAD"]);

  const reason =
    rejectionReason.trim();

  if (!reason) {
    throw new Error(
      "A rejection reason is required."
    );
  }

  const requests = await sql`
    SELECT
      id,
      status
    FROM club_registration_requests
    WHERE id = ${requestId}
    LIMIT 1
  `;

  const request = requests[0];

  if (!request) {
    throw new Error(
      "Club registration request not found."
    );
  }

  if (request.status !== "PENDING") {
    throw new Error(
      "This registration request has already been reviewed."
    );
  }

  await sql`
    UPDATE club_registration_requests
    SET
      status = 'REJECTED',
      reviewed_by = ${session.id},
      reviewed_at = CURRENT_TIMESTAMP,
      rejection_reason = ${reason},
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${requestId}
  `;

  revalidatePath("/head/club-requests");
  revalidatePath("/club/register");
  revalidatePath("/");

  return {
    success: true,
  };
}