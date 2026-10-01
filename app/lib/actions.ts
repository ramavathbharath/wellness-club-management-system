"use server";

import { sql } from "@/app/lib/db";
import { requireRole } from "@/app/lib/require-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/* =========================================================
   OWNERSHIP HELPERS
========================================================= */

/*
 * Verify that a member belongs to a club owned by
 * the currently logged-in club owner.
 */
async function getOwnedMember(
  memberId: string,
  ownerId: string
) {
  const members = await sql`
    SELECT
      members.id,
      members.club_id,
      members.name,
      members.active
    FROM members
    JOIN clubs
      ON members.club_id = clubs.id
    WHERE members.id = ${memberId}
      AND clubs.owner_id = ${ownerId}
    LIMIT 1
  `;

  return members[0];
}

/*
 * Verify that a payment belongs to a member whose
 * club is owned by the currently logged-in owner.
 */
async function getOwnedPayment(
  paymentId: string,
  ownerId: string
) {
  const payments = await sql`
    SELECT
      payments.id,
      payments.member_id
    FROM payments
    JOIN members
      ON payments.member_id = members.id
    JOIN clubs
      ON members.club_id = clubs.id
    WHERE payments.id = ${paymentId}
      AND clubs.owner_id = ${ownerId}
    LIMIT 1
  `;

  return payments[0];
}

/*
 * Verify that a nutrition plan belongs to a member
 * whose club is owned by the current owner.
 */
async function getOwnedNutritionPlan(
  planId: string,
  ownerId: string
) {
  const plans = await sql`
    SELECT
      nutrition_plans.id,
      nutrition_plans.member_id
    FROM nutrition_plans
    JOIN members
      ON nutrition_plans.member_id = members.id
    JOIN clubs
      ON members.club_id = clubs.id
    WHERE nutrition_plans.id = ${planId}
      AND clubs.owner_id = ${ownerId}
    LIMIT 1
  `;

  return plans[0];
}

/* =========================================================
   MEMBERS
========================================================= */

export async function addMember(formData: FormData) {
  const session = await requireRole(["CLUB_OWNER"]);

  const name = formData.get("name")?.toString();
  const phone = formData.get("phone")?.toString();
  const age = formData.get("age")?.toString();
  const gender = formData.get("gender")?.toString();

  const sponsorMemberId =
    formData.get("sponsor_member_id")?.toString();

  if (!name) {
    throw new Error("Member name is required.");
  }

  const ownerId = session.id;

  /*
   * A club owner may have multiple clubs.
   *
   * For now, new members are added to the owner's
   * first-created club, preserving the existing behavior.
   */
  const clubs = await sql`
    SELECT id
    FROM clubs
    WHERE owner_id = ${ownerId}
    ORDER BY created_at ASC
    LIMIT 1
  `;

  const club = clubs[0];

  if (!club) {
    throw new Error(
      "No club is assigned to this club owner."
    );
  }

  /*
   * Sponsor validation.
   *
   * A sponsor can belong to ANY club.
   *
   * We only require:
   * 1. Sponsor exists.
   * 2. Sponsor is active.
   *
   * We intentionally do NOT restrict the sponsor
   * using club_id.
   */
  let sponsorId: string | null = null;

  if (sponsorMemberId) {
    /*
     * Prevent a member from sponsoring themselves.
     *
     * This check is mainly relevant for updateMember,
     * but keeping validation here makes the server action
     * safer if the form is manipulated manually.
     */
    const sponsors = await sql`
      SELECT
        id,
        club_id,
        active
      FROM members
      WHERE id = ${sponsorMemberId}
      LIMIT 1
    `;

    const sponsor = sponsors[0];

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

    sponsorId = sponsor.id;
  }

  /*
   * Create the new member.
   *
   * The member itself is ALWAYS created inside
   * the logged-in owner's club.
   *
   * The sponsor may be from another club.
   */
  await sql`
    INSERT INTO members (
      name,
      phone,
      age,
      gender,
      club_id,
      sponsor_member_id
    )
    VALUES (
      ${name},
      ${phone || null},
      ${age ? Number(age) : null},
      ${gender || null},
      ${club.id},
      ${sponsorId}
    )
  `;

  revalidatePath("/members");
  revalidatePath("/members/new");
  revalidatePath("/");
  redirect("/members");
}

export async function deleteMember(id: string) {
  const session = await requireRole(["CLUB_OWNER"]);

  /*
   * Make sure this member belongs to a club owned
   * by the currently logged-in club owner.
   */
  const memberResult = await sql`
    SELECT
      members.id
    FROM members
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE
      members.id = ${id}
      AND clubs.owner_id = ${session.id}
    LIMIT 1
  `;

  const member = memberResult[0];

  if (!member) {
    throw new Error(
      "Member not found or you do not have permission to delete this member."
    );
  }

  /*
   * Remove records that depend on this member.
   * The member itself is deleted only after the
   * related records have been removed.
   */

  await sql`
    DELETE FROM visits
    WHERE member_id = ${id}
  `;

  await sql`
    DELETE FROM payments
    WHERE member_id = ${id}
  `;

  await sql`
    DELETE FROM nutrition_plans
    WHERE member_id = ${id}
  `;

  await sql`
    DELETE FROM wellness_evaluations
    WHERE member_id = ${id}
  `;

  await sql`
    DELETE FROM measurements
    WHERE member_id = ${id}
  `;

  /*
   * If other members use this member as their sponsor,
   * remove that sponsor relationship rather than deleting
   * those other members.
   */
  await sql`
    UPDATE members
    SET sponsor_member_id = NULL
    WHERE sponsor_member_id = ${id}
  `;

  /*
   * Finally delete the member.
   */
  await sql`
    DELETE FROM members
    WHERE id = ${id}
  `;

  revalidatePath("/members");
  revalidatePath("/members/profile");
  revalidatePath("/visits");
  revalidatePath("/payments");
  revalidatePath("/measurements");
  revalidatePath("/wellness-evaluation");
  revalidatePath("/");
}

export async function updateMember(
  memberId: string,
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  const name = formData.get("name")?.toString();
  const phone = formData.get("phone")?.toString();
  const age = formData.get("age")?.toString();
  const gender = formData.get("gender")?.toString();

  const sponsorMemberId =
    formData.get("sponsor_member_id")?.toString() ||
    null;

  if (!name) {
    throw new Error("Member name is required.");
  }

  const ownerId = session.id;

  /*
   * Find the owner's club.
   */
  const clubs = await sql`
    SELECT id
    FROM clubs
    WHERE owner_id = ${ownerId}
    ORDER BY created_at ASC
    LIMIT 1
  `;

  const club = clubs[0];

  if (!club) {
    throw new Error(
      "No club is assigned to this club owner."
    );
  }

  /*
   * Verify the member being edited belongs
   * to the owner's club.
   */
  const memberResult = await sql`
    SELECT
      id,
      club_id
    FROM members
    WHERE id = ${memberId}
    LIMIT 1
  `;

  const member = memberResult[0];

  if (!member) {
    throw new Error("Member not found.");
  }

  if (member.club_id !== club.id) {
    throw new Error(
      "You cannot edit a member from another club."
    );
  }

  /*
   * Sponsor validation.
   *
   * IMPORTANT:
   * Sponsor can belong to ANY club.
   */
  let sponsorId: string | null = null;

  if (sponsorMemberId) {
    /*
     * A member cannot sponsor themselves.
     */
    if (sponsorMemberId === memberId) {
      throw new Error(
        "A member cannot be their own sponsor."
      );
    }

    /*
     * Sponsor must exist and be active.
     *
     * NO club_id restriction here.
     */
    const sponsorResult = await sql`
      SELECT
        id,
        active,
        club_id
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

    sponsorId = sponsor.id;
  }

  /*
   * Update member.
   */
  await sql`
    UPDATE members
    SET
      name = ${name},
      phone = ${phone || null},
      age = ${age ? Number(age) : null},
      gender = ${gender || null},
      sponsor_member_id = ${sponsorId}
    WHERE id = ${memberId}
      AND club_id = ${club.id}
  `;

  /*
   * Refresh pages.
   */
  revalidatePath("/members");
  revalidatePath("/members/edit");
  revalidatePath("/members/profile");
  revalidatePath("/");

  /*
   * Return to profile.
   */
  redirect(
    `/members/profile?member=${encodeURIComponent(
      memberId
    )}`
  );
}

/* =========================================================
   VISITS
========================================================= */

export async function addVisit(formData: FormData) {
  const session = await requireRole(["CLUB_OWNER"]);

  const memberId =
    formData.get("member_id")?.toString();

  const visitDate =
    formData.get("visit_date")?.toString();

  const healthCondition =
    formData.get("health_condition")?.toString();

  const healthStatusReview =
    formData.get("health_status_review")?.toString();

  const weightBefore =
    formData.get("weight_before")?.toString();

  const weightAfter =
    formData.get("weight_after")?.toString();

  const notes =
    formData.get("notes")?.toString();

  if (!memberId) {
    throw new Error("Please select a member.");
  }

  if (!visitDate) {
    throw new Error("Visit date is required.");
  }

  const member = await getOwnedMember(
    memberId,
    session.id
  );

  if (!member) {
    throw new Error(
      "Member not found or you do not have access to this member."
    );
  }

  if (!member.active) {
    throw new Error(
      "This member is inactive and cannot have a new visit recorded."
    );
  }

  const existingVisit = await sql`
    SELECT id
    FROM visits
    WHERE member_id = ${memberId}
      AND visit_date = ${visitDate}
    LIMIT 1
  `;

  if (existingVisit.length > 0) {
    throw new Error(
      "A visit for this member already exists on this date."
    );
  }

  await sql`
    INSERT INTO visits (
      member_id,
      visit_date,
      visit_source,
      health_condition,
      health_status_review,
      weight_before,
      weight_after,
      notes
    )
    VALUES (
      ${memberId},
      ${visitDate},
      'MANUAL',
      ${healthCondition || null},
      ${healthStatusReview || null},
      ${weightBefore ? Number(weightBefore) : null},
      ${weightAfter ? Number(weightAfter) : null},
      ${notes || null}
    )
  `;

  revalidatePath("/visits");
  revalidatePath("/members");
  revalidatePath("/members/profile");
  revalidatePath("/");
  redirect("/visits");
}

/* =========================================================
   QR CHECK-IN REQUEST
========================================================= */

/*
 * This action intentionally does NOT require authentication.
 *
 * Members use the public club QR code.
 *
 * Security is provided by:
 * 1. Valid club_code
 * 2. Member must belong to that club
 * 3. Member must be active
 * 4. Existing visit protection
 * 5. Existing pending-request protection
 */
export async function createCheckInRequest(
  formData: FormData
) {
  const memberId =
    formData.get("member_id")?.toString();

  const clubCode =
    formData.get("club_code")?.toString();

  if (!memberId) {
    throw new Error("Member is required.");
  }

  if (!clubCode) {
    throw new Error("Club is required.");
  }

  const clubs = await sql`
    SELECT
      id,
      club_code
    FROM clubs
    WHERE club_code = ${clubCode}
    LIMIT 1
  `;

  const club = clubs[0];

  if (!club) {
    throw new Error("Club not found.");
  }

  const members = await sql`
    SELECT
      id,
      club_id,
      name,
      active
    FROM members
    WHERE id = ${memberId}
      AND club_id = ${club.id}
    LIMIT 1
  `;

  const member = members[0];

  if (!member) {
    throw new Error(
      "This member does not belong to this club."
    );
  }

  if (!member.active) {
    throw new Error("This member is inactive.");
  }

  const existingVisit = await sql`
    SELECT id
    FROM visits
    WHERE member_id = ${memberId}
      AND visit_date = CURRENT_DATE
    LIMIT 1
  `;

  if (existingVisit.length > 0) {
    redirect(
      `/check-in/status?already=true&member=${memberId}`
    );
  }

  const existingRequest = await sql`
    SELECT id
    FROM check_in_requests
    WHERE member_id = ${memberId}
      AND club_id = ${club.id}
      AND request_date = CURRENT_DATE
      AND status = 'PENDING'
    LIMIT 1
  `;

  if (existingRequest.length > 0) {
    redirect(
      `/check-in/status?request=${existingRequest[0].id}`
    );
  }

  const insertedRequests = await sql`
    INSERT INTO check_in_requests (
      member_id,
      club_id,
      request_date,
      request_time,
      status
    )
    VALUES (
      ${member.id},
      ${club.id},
      CURRENT_DATE,
      CURRENT_TIMESTAMP,
      'PENDING'
    )
    RETURNING id
  `;

  const requestId = insertedRequests[0]?.id;

  if (!requestId) {
    throw new Error(
      "Unable to create the check-in request."
    );
  }

  redirect(
    `/check-in/status?request=${requestId}`
  );
}

/* =========================================================
   QR CHECK-IN APPROVAL
========================================================= */

export async function approveCheckInRequest(
  requestId: string
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!requestId) {
    throw new Error(
      "Check-in request is required."
    );
  }

  const requests = await sql`
    SELECT
      cir.id,
      cir.member_id,
      cir.club_id,
      cir.status,
      members.name AS member_name
    FROM check_in_requests cir
    JOIN members
      ON members.id = cir.member_id
    JOIN clubs
      ON clubs.id = cir.club_id
    WHERE cir.id = ${requestId}
      AND clubs.owner_id = ${session.id}
    LIMIT 1
  `;

  const request = requests[0];

  if (!request) {
    throw new Error(
      "Check-in request not found or you do not have access to it."
    );
  }

  if (request.status !== "PENDING") {
    throw new Error(
      "This check-in request has already been processed."
    );
  }

  const existingVisit = await sql`
    SELECT id
    FROM visits
    WHERE member_id = ${request.member_id}
      AND visit_date = CURRENT_DATE
    LIMIT 1
  `;

  if (existingVisit.length > 0) {
    await sql`
      UPDATE check_in_requests
      SET
        status = 'APPROVED',
        approved_by = ${session.id},
        approved_at = CURRENT_TIMESTAMP
      WHERE id = ${request.id}
    `;

    revalidatePath("/visits");
    revalidatePath("/members");
    revalidatePath("/members/profile");
    revalidatePath("/");
    return;
  }

  await sql.begin(async (transaction) => {
    await transaction`
      UPDATE check_in_requests
      SET
        status = 'APPROVED',
        approved_by = ${session.id},
        approved_at = CURRENT_TIMESTAMP
      WHERE id = ${request.id}
    `;

    await transaction`
      INSERT INTO visits (
        member_id,
        visit_date,
        visit_source
      )
      VALUES (
        ${request.member_id},
        CURRENT_DATE,
        'QR'
      )
    `;
  });

  revalidatePath("/visits");
  revalidatePath("/members");
  revalidatePath("/members/profile");
  revalidatePath("/");
}

export async function rejectCheckInRequest(
  requestId: string,
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!requestId) {
    throw new Error(
      "Check-in request is required."
    );
  }

  /*
   * The form currently does not contain a rejection
   * reason field, so this will normally be null.
   *
   * If you later add:
   *
   * <input name="rejection_reason" />
   *
   * this action will automatically read it.
   */
  const rejectionReason =
    formData.get("rejection_reason")?.toString() || null;

  const requests = await sql`
    SELECT
      cir.id,
      cir.status
    FROM check_in_requests cir
    JOIN clubs
      ON clubs.id = cir.club_id
    WHERE cir.id = ${requestId}
      AND clubs.owner_id = ${session.id}
    LIMIT 1
  `;

  const request = requests[0];

  if (!request) {
    throw new Error(
      "Check-in request not found or you do not have access to it."
    );
  }

  if (request.status !== "PENDING") {
    throw new Error(
      "This check-in request has already been processed."
    );
  }

  await sql`
    UPDATE check_in_requests
    SET
      status = 'REJECTED',
      rejection_reason = ${rejectionReason}
    WHERE id = ${request.id}
  `;

  revalidatePath("/visits");
  revalidatePath("/members");
  revalidatePath("/members/profile");
  revalidatePath("/");
}

/* =========================================================
   DELETE VISIT
========================================================= */

export async function deleteVisit(id: string) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!id) {
    throw new Error("Visit ID is required.");
  }

  const visits = await sql`
    SELECT visits.id
    FROM visits
    JOIN members
      ON visits.member_id = members.id
    JOIN clubs
      ON members.club_id = clubs.id
    WHERE visits.id = ${id}
      AND clubs.owner_id = ${session.id}
    LIMIT 1
  `;

  if (visits.length === 0) {
    throw new Error(
      "Visit not found or you do not have permission to delete it."
    );
  }

  await sql`
    DELETE FROM visits
    WHERE id = ${id}
  `;

  revalidatePath("/visits");
  revalidatePath("/");
  revalidatePath("/members/profile");
}

/* =========================================================
   PAYMENTS
========================================================= */

export async function addPayment(
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  const memberId =
    formData.get("member_id")?.toString();

  const amount =
    formData.get("amount")?.toString();

  const paymentDate =
    formData.get("payment_date")?.toString();

  const paymentMethod =
    formData.get("payment_method")?.toString();

  const notes =
    formData.get("notes")?.toString();

  if (!memberId) {
    throw new Error("Please select a member.");
  }

  if (!amount) {
    throw new Error(
      "Please enter the payment amount."
    );
  }

  const member = await getOwnedMember(
    memberId,
    session.id
  );

  if (!member) {
    throw new Error(
      "Member not found or you do not have access to this member."
    );
  }

  if (!member.active) {
    throw new Error(
      "This member is inactive."
    );
  }

  const numericAmount = Number(amount);

  if (
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    throw new Error(
      "Payment amount must be greater than zero."
    );
  }

  await sql`
    INSERT INTO payments (
      member_id,
      amount,
      payment_date,
      payment_method,
      notes
    )
    VALUES (
      ${memberId},
      ${numericAmount},
      COALESCE(
        ${paymentDate || null},
        CURRENT_DATE
      ),
      ${paymentMethod || null},
      ${notes || null}
    )
  `;

  revalidatePath("/payments");
  revalidatePath("/");
  revalidatePath("/members/profile");

  redirect("/payments");
}

export async function updatePayment(
  id: string,
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!id) {
    throw new Error("Payment ID is required.");
  }

  const memberId =
    formData.get("member_id")?.toString();

  const amount =
    formData.get("amount")?.toString();

  const paymentDate =
    formData.get("payment_date")?.toString();

  const paymentMethod =
    formData.get("payment_method")?.toString();

  const notes =
    formData.get("notes")?.toString();

  if (!memberId) {
    throw new Error("Please select a member.");
  }

  if (!amount) {
    throw new Error(
      "Please enter the payment amount."
    );
  }

  const payment = await getOwnedPayment(
    id,
    session.id
  );

  if (!payment) {
    throw new Error(
      "Payment not found or you do not have permission to update it."
    );
  }

  const newMember = await getOwnedMember(
    memberId,
    session.id
  );

  if (!newMember) {
    throw new Error(
      "The selected member does not belong to your club."
    );
  }

  const numericAmount = Number(amount);

  if (
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    throw new Error(
      "Payment amount must be greater than zero."
    );
  }

  await sql`
    UPDATE payments
    SET
      member_id = ${memberId},
      amount = ${numericAmount},
      payment_date = COALESCE(
        ${paymentDate || null},
        CURRENT_DATE
      ),
      payment_method = ${paymentMethod || null},
      notes = ${notes || null}
    WHERE id = ${id}
  `;

  revalidatePath("/payments");
  revalidatePath("/");
  revalidatePath("/members/profile");

  redirect("/payments");
}

export async function deletePayment(
  id: string
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!id) {
    throw new Error("Payment ID is required.");
  }

  const payment = await getOwnedPayment(
    id,
    session.id
  );

  if (!payment) {
    throw new Error(
      "Payment not found or you do not have permission to delete it."
    );
  }

  await sql`
    DELETE FROM payments
    WHERE id = ${id}
  `;

  revalidatePath("/payments");
  revalidatePath("/");
  revalidatePath("/members/profile");
}

/* =========================================================
   NUTRITION PLAN
========================================================= */

export async function addNutritionPlan(
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  const memberId =
    formData.get("member_id")?.toString();

  const nutritionType =
    formData.get("nutrition_type")?.toString();

  const nutritionSet =
    formData.get("nutrition_set")?.toString();

  const durationDays =
    formData.get("duration_days")?.toString();

  const startDate =
    formData.get("start_date")?.toString();

  const notes =
    formData.get("notes")?.toString();

  if (!memberId) {
    throw new Error("Please select a member.");
  }

  if (!nutritionType) {
    throw new Error(
      "Please select a nutrition type."
    );
  }

  if (
    nutritionType !== "CLUB" &&
    nutritionType !== "OWN"
  ) {
    throw new Error("Invalid nutrition type.");
  }

  if (!nutritionSet) {
    throw new Error(
      "Please enter the nutrition set."
    );
  }

  if (!durationDays) {
    throw new Error(
      "Please enter the duration."
    );
  }

  const member = await getOwnedMember(
    memberId,
    session.id
  );

  if (!member) {
    throw new Error(
      "Member not found or you do not have access to this member."
    );
  }

  const days = Number(durationDays);

  if (
    !Number.isInteger(days) ||
    days <= 0
  ) {
    throw new Error(
      "Duration must be a positive number of days."
    );
  }

  const start =
    startDate ||
    new Date().toISOString().slice(0, 10);

  await sql`
    INSERT INTO nutrition_plans (
      member_id,
      nutrition_type,
      nutrition_set,
      duration_days,
      start_date,
      end_date,
      notes
    )
    VALUES (
      ${memberId},
      ${nutritionType},
      ${nutritionSet},
      ${days},
      ${start},
      (${start}::date + (${days} - 1)),
      ${notes || null}
    )
  `;

  revalidatePath("/payments");
  revalidatePath("/members/profile");
  revalidatePath("/members");
  revalidatePath("/");

  redirect("/payments");
}

export async function updateNutritionPlan(
  id: string,
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!id) {
    throw new Error(
      "Nutrition plan ID is required."
    );
  }

  const memberId =
    formData.get("member_id")?.toString();

  const nutritionType =
    formData.get("nutrition_type")?.toString();

  const nutritionSet =
    formData.get("nutrition_set")?.toString();

  const durationDays =
    formData.get("duration_days")?.toString();

  const startDate =
    formData.get("start_date")?.toString();

  const notes =
    formData.get("notes")?.toString();

  if (!memberId) {
    throw new Error("Please select a member.");
  }

  if (
    nutritionType !== "CLUB" &&
    nutritionType !== "OWN"
  ) {
    throw new Error("Invalid nutrition type.");
  }

  if (!nutritionSet) {
    throw new Error(
      "Please enter the nutrition set."
    );
  }

  if (!durationDays) {
    throw new Error(
      "Please enter the duration."
    );
  }

  const plan = await getOwnedNutritionPlan(
    id,
    session.id
  );

  if (!plan) {
    throw new Error(
      "Nutrition plan not found or you do not have permission to update it."
    );
  }

  const member = await getOwnedMember(
    memberId,
    session.id
  );

  if (!member) {
    throw new Error(
      "The selected member does not belong to your club."
    );
  }

  const days = Number(durationDays);

  if (
    !Number.isInteger(days) ||
    days <= 0
  ) {
    throw new Error(
      "Duration must be a positive number of days."
    );
  }

  const start =
    startDate ||
    new Date().toISOString().slice(0, 10);

  await sql`
    UPDATE nutrition_plans
    SET
      member_id = ${memberId},
      nutrition_type = ${nutritionType},
      nutrition_set = ${nutritionSet},
      duration_days = ${days},
      start_date = ${start},
      end_date = (${start}::date + (${days} - 1)),
      notes = ${notes || null}
    WHERE id = ${id}
  `;

  revalidatePath("/payments");
  revalidatePath("/members/profile");
  revalidatePath("/members");
  revalidatePath("/");

  redirect("/payments");
}

export async function deleteNutritionPlan(
  id: string
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!id) {
    throw new Error(
      "Nutrition plan ID is required."
    );
  }

  const plan = await getOwnedNutritionPlan(
    id,
    session.id
  );

  if (!plan) {
    throw new Error(
      "Nutrition plan not found or you do not have permission to delete it."
    );
  }

  await sql`
    DELETE FROM nutrition_plans
    WHERE id = ${id}
  `;

  revalidatePath("/payments");
  revalidatePath("/members/profile");
  revalidatePath("/members");
  revalidatePath("/");
}

/* =========================================================
   MEMBER STATUS
========================================================= */

export async function toggleMemberStatus(
  id: string,
  active: boolean
) {
  const session = await requireRole(["CLUB_OWNER"]);

  if (!id) {
    throw new Error("Member ID is required.");
  }

  const member = await getOwnedMember(
    id,
    session.id
  );

  if (!member) {
    throw new Error(
      "Member not found or you do not have permission to change this member."
    );
  }

  await sql`
    UPDATE members
    SET active = ${active}
    WHERE id = ${id}
  `;

  revalidatePath("/members");
  revalidatePath("/members/profile");
  revalidatePath("/check-in");
  revalidatePath("/");
}

/* =========================================================
   WELLNESS EVALUATION
========================================================= */

export async function addWellnessEvaluation(
  formData: FormData
) {
  const session = await requireRole(["CLUB_OWNER"]);

  const memberId =
    formData.get("member_id")?.toString();

  const evaluationDate =
    formData.get("evaluation_date")?.toString();

  const wellnessGoal =
    formData.get("wellness_goal")?.toString();

  const lifestyleHabits =
    formData.get("lifestyle_habits")?.toString();

  const nutritionHabits =
    formData.get("nutrition_habits")?.toString();

  const physicalActivity =
    formData.get("physical_activity")?.toString();

  const sleepHabits =
    formData.get("sleep_habits")?.toString();

  const waterIntake =
    formData.get("water_intake")?.toString();

  const notes =
    formData.get("notes")?.toString();

  if (!memberId) {
    throw new Error("Please select a member.");
  }

  const member = await getOwnedMember(
    memberId,
    session.id
  );

  if (!member) {
    throw new Error(
      "Member not found or you do not have access to this member."
    );
  }

  await sql`
    INSERT INTO wellness_evaluations (
      member_id,
      evaluation_date,
      wellness_goal,
      lifestyle_habits,
      nutrition_habits,
      physical_activity,
      sleep_habits,
      water_intake,
      notes
    )
    VALUES (
      ${memberId},
      COALESCE(
        ${evaluationDate || null},
        CURRENT_DATE
      ),
      ${wellnessGoal || null},
      ${lifestyleHabits || null},
      ${nutritionHabits || null},
      ${physicalActivity || null},
      ${sleepHabits || null},
      ${waterIntake || null},
      ${notes || null}
    )
  `;

  revalidatePath("/wellness-evaluation");
  revalidatePath("/members/profile");

  redirect("/wellness-evaluation");
}

/* =========================================================
   MEASUREMENTS
========================================================= */

export async function addMeasurement(formData: FormData) {
  const session = await requireRole(["CLUB_OWNER"]);

  const memberId =
    formData.get("member_id")?.toString();

  const measurementDate =
    formData.get("measurement_date")?.toString();

  const weight =
    formData.get("weight")?.toString();

  const height =
    formData.get("height")?.toString();

  const bodyFat =
    formData.get("body_fat")?.toString();

  const visceralFat =
    formData.get("visceral_fat")?.toString();

  const bmr =
    formData.get("bmr")?.toString();

  const bmi =
    formData.get("bmi")?.toString();

  const bodyAge =
    formData.get("body_age")?.toString();

  const trunkSubcutaneousFat =
    formData
      .get("trunk_subcutaneous_fat")
      ?.toString();

  const skeletalMuscle =
    formData
      .get("skeletal_muscle")
      ?.toString();

  const notes =
    formData.get("notes")?.toString();

  /* =====================================================
     VALIDATION
     ===================================================== */

  if (!memberId) {
    throw new Error("Member is required.");
  }

  if (!measurementDate) {
    throw new Error(
      "Measurement date is required."
    );
  }

  /* =====================================================
     VERIFY MEMBER ACCESS
     
     A CLUB_OWNER can only add measurements for
     members belonging to their own club.
     ===================================================== */

  const members = await sql`
    SELECT
      members.id
    FROM members
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE members.id = ${memberId}
      AND clubs.owner_id = ${session.id}
      AND members.active = TRUE
    LIMIT 1
  `;

  const member = members[0];

  if (!member) {
    throw new Error(
      "Member not found or you do not have access to this member."
    );
  }

  /* =====================================================
     INSERT MEASUREMENT

     Waist / Chest / Arms are intentionally NOT included.
     ===================================================== */

  await sql`
    INSERT INTO measurements (
      member_id,
      measurement_date,
      weight,
      height,
      body_fat,
      visceral_fat,
      bmr,
      bmi,
      body_age,
      trunk_subcutaneous_fat,
      skeletal_muscle,
      notes
    )
    VALUES (
      ${memberId},
      ${measurementDate},

      ${
        weight !== undefined &&
        weight !== ""
          ? Number(weight)
          : null
      },

      ${
        height !== undefined &&
        height !== ""
          ? Number(height)
          : null
      },

      ${
        bodyFat !== undefined &&
        bodyFat !== ""
          ? Number(bodyFat)
          : null
      },

      ${
        visceralFat !== undefined &&
        visceralFat !== ""
          ? Number(visceralFat)
          : null
      },

      ${
        bmr !== undefined &&
        bmr !== ""
          ? Number(bmr)
          : null
      },

      ${
        bmi !== undefined &&
        bmi !== ""
          ? Number(bmi)
          : null
      },

      ${
        bodyAge !== undefined &&
        bodyAge !== ""
          ? Number(bodyAge)
          : null
      },

      ${
        trunkSubcutaneousFat !== undefined &&
        trunkSubcutaneousFat !== ""
          ? Number(trunkSubcutaneousFat)
          : null
      },

      ${
        skeletalMuscle !== undefined &&
        skeletalMuscle !== ""
          ? Number(skeletalMuscle)
          : null
      },

      ${notes || null}
    )
  `;

  /* =====================================================
     REVALIDATE PAGES
     ===================================================== */

  revalidatePath("/measurements");
  revalidatePath("/members");
  revalidatePath("/members/profile");

  /* =====================================================
     REDIRECT
     ===================================================== */

  redirect("/measurements");
}