import { requireAuth } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import {
  addNutritionPlan,
  toggleMemberStatus,
} from "@/app/lib/actions";
import ProgressChart from "@/app/ui/progress-chart";
import ProfilePhoto from "@/app/ui/profile-photo";
import BodyProgress from "@/app/ui/body-progress";

type Measurement = {
  id: string;
  measurement_date: string;
  weight: number | string | null;
  height: number | string | null;
  notes: string | null;
};

type BodyProgressPhoto = {
  id: string;
  photo_url: string;
  photo_date: string;
  week_number: number | null;
  notes: string | null;
};

export default async function MemberProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string }>;
}) {
  const session = await requireAuth();

  const params = await searchParams;
  const selectedId = params.member;

  const isClubOwner = session.role === "CLUB_OWNER";

  // ============================================================
  // Get members
  // ============================================================

  const members = isClubOwner
    ? await sql`
        SELECT
          members.id,
          members.name,
          members.member_code,
          members.phone,
          members.age,
          members.gender,
          members.active,
          members.profile_image,
          members.created_at,
          members.sponsor_member_id
        FROM members
        INNER JOIN clubs
          ON clubs.id = members.club_id
        WHERE clubs.owner_id = ${session.id}
        ORDER BY members.name ASC
      `
    : await sql`
        SELECT
          id,
          name,
          member_code,
          phone,
          age,
          gender,
          active,
          profile_image,
          created_at,
          sponsor_member_id
        FROM members
        ORDER BY name ASC
      `;

  // ============================================================
  // No member selected
  // ============================================================

  if (!selectedId) {
    return (
      <main className="wellness-page min-h-screen p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <div className="wellness-glass-strong rounded-3xl p-6 sm:p-8">
            <p className="text-sm font-medium text-emerald-600">
              Wellness Club
            </p>

            <h1 className="mt-1 text-3xl font-bold text-gray-900">
              Member Profile
            </h1>

            <p className="mt-2 text-gray-600">
              Select a member to view their profile.
            </p>

            <form method="GET" className="mt-6 max-w-xl">
              <label className="block text-sm font-medium text-gray-700">
                Select Member
              </label>

              <select
                name="member"
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                defaultValue=""
              >
                <option value="">Select a member</option>

                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                    {member.member_code
                      ? ` — ${member.member_code}`
                      : ""}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="mt-4 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700"
              >
                View Profile
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  // ============================================================
  // Get selected member
  // ============================================================

  const selectedMembers = isClubOwner
    ? await sql`
        SELECT
          members.id,
          members.name,
          members.member_code,
          members.phone,
          members.age,
          members.gender,
          members.active,
          members.profile_image,
          members.created_at,
          members.sponsor_member_id
        FROM members
        INNER JOIN clubs
          ON clubs.id = members.club_id
        WHERE members.id = ${selectedId}
          AND clubs.owner_id = ${session.id}
        LIMIT 1
      `
    : await sql`
        SELECT
          id,
          name,
          member_code,
          phone,
          age,
          gender,
          active,
          profile_image,
          created_at,
          sponsor_member_id
        FROM members
        WHERE id = ${selectedId}
        LIMIT 1
      `;

  const selectedMember = selectedMembers[0];

  if (!selectedMember) {
    return (
      <main className="wellness-page min-h-screen p-8">
        <div className="mx-auto max-w-6xl">
          <div className="wellness-glass-strong rounded-3xl p-8">
            <h1 className="text-2xl font-bold text-gray-900">
              Member not found
            </h1>

            <p className="mt-2 text-gray-600">
              The selected member could not be found.
            </p>
          </div>
        </div>
      </main>
    );
  }

  // ============================================================
  // Sponsor / Reference
  // ============================================================

  const sponsorMembers = selectedMember.sponsor_member_id
    ? isClubOwner
      ? await sql`
          SELECT
            members.id,
            members.name,
            members.member_code,
            members.profile_image,
            members.active
          FROM members
          INNER JOIN clubs
            ON clubs.id = members.club_id
          WHERE members.id = ${selectedMember.sponsor_member_id}
            AND clubs.owner_id = ${session.id}
          LIMIT 1
        `
      : await sql`
          SELECT
            id,
            name,
            member_code,
            profile_image,
            active
          FROM members
          WHERE id = ${selectedMember.sponsor_member_id}
          LIMIT 1
        `
    : [];

  const sponsor = sponsorMembers[0] ?? null;

  const hasSponsor =
    Boolean(selectedMember.sponsor_member_id);

  // ============================================================
  // Members referred by this member
  // ============================================================

  const referredMembers = isClubOwner
    ? await sql`
        SELECT
          members.id,
          members.name,
          members.member_code,
          members.profile_image,
          members.active
        FROM members
        INNER JOIN clubs
          ON clubs.id = members.club_id
        WHERE members.sponsor_member_id = ${selectedMember.id}
          AND clubs.owner_id = ${session.id}
        ORDER BY members.name ASC
      `
    : await sql`
        SELECT
          id,
          name,
          member_code,
          profile_image,
          active
        FROM members
        WHERE sponsor_member_id = ${selectedMember.id}
        ORDER BY name ASC
      `;

  // ============================================================
  // Visit history
  // ============================================================

  const visits = await sql`
    SELECT
      id,
      visit_date,
      health_condition,
      health_status_review,
      weight_before,
      weight_after,
      notes
    FROM visits
    WHERE member_id = ${selectedMember.id}
    ORDER BY visit_date DESC, id DESC
  `;

  // ============================================================
  // Payment history
  // ============================================================

  const payments = await sql`
    SELECT
      id,
      amount,
      payment_date,
      payment_method,
      notes
    FROM payments
    WHERE member_id = ${selectedMember.id}
    ORDER BY payment_date DESC, id DESC
  `;

  // ============================================================
  // Measurements
  // ============================================================

  const measurements =
    await sql<Measurement[]>`
      SELECT
        id,
        measurement_date,
        weight,
        height,
        notes
      FROM measurements
      WHERE member_id = ${selectedMember.id}
      ORDER BY measurement_date ASC, id ASC
    `;

  // ============================================================
  // Weekly body progress photos
  // ============================================================

  const bodyProgressPhotos =
    await sql<BodyProgressPhoto[]>`
      SELECT
        id,
        photo_url,
        photo_date,
        week_number,
        notes
      FROM body_progress_photos
      WHERE member_id = ${selectedMember.id}
      ORDER BY photo_date ASC, id ASC
    `;

  // ============================================================
  // Nutrition Plans
  // ============================================================

  const nutritionPlans = await sql`
    SELECT
      id,
      nutrition_type,
      nutrition_set,
      duration_days,
      start_date,
      end_date,
      notes,

      CASE
        WHEN CURRENT_DATE < start_date::date
          THEN duration_days

        WHEN CURRENT_DATE <= end_date::date
          THEN (end_date::date - CURRENT_DATE) + 1

        ELSE 0
      END AS days_remaining,

      CASE
        WHEN CURRENT_DATE < start_date::date
          THEN 'Upcoming'

        WHEN CURRENT_DATE >= start_date::date
          AND CURRENT_DATE <= end_date::date
          AND (end_date::date - CURRENT_DATE) + 1 <= 3
          THEN 'Ending Soon'

        WHEN CURRENT_DATE >= start_date::date
          AND CURRENT_DATE <= end_date::date
          THEN 'Active'

        ELSE 'Expired'
      END AS plan_status

    FROM nutrition_plans

    WHERE member_id = ${selectedMember.id}

    ORDER BY
      CASE
        WHEN CURRENT_DATE >= start_date::date
          AND CURRENT_DATE <= end_date::date
          THEN 0

        WHEN CURRENT_DATE < start_date::date
          THEN 1

        ELSE 2
      END,

      start_date DESC,
      id DESC
  `;

  // ============================================================
  // Current Nutrition Plan
  // ============================================================

  const currentNutritionPlan =
    nutritionPlans.length > 0
      ? nutritionPlans[0]
      : null;

  const nutritionDaysRemaining =
    currentNutritionPlan
      ? Number(currentNutritionPlan.days_remaining)
      : null;

  const nutritionPlanStatus =
    currentNutritionPlan
      ? String(currentNutritionPlan.plan_status)
      : "";

  // ============================================================
  // Summary calculations
  // ============================================================

  const totalVisits = visits.length;

  const totalPaid = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.amount || 0),
    0
  );

  const latestMeasurement =
    measurements.length > 0
      ? measurements[measurements.length - 1]
      : null;

  const latestWeight =
    latestMeasurement?.weight !== null &&
    latestMeasurement?.weight !== undefined
      ? Number(latestMeasurement.weight)
      : null;

  const latestHeight =
    latestMeasurement?.height !== null &&
    latestMeasurement?.height !== undefined
      ? Number(latestMeasurement.height)
      : null;

  const bmi =
    latestWeight !== null &&
    latestHeight !== null &&
    latestHeight > 0
      ? latestWeight /
        Math.pow(latestHeight / 100, 2)
      : null;

  let bmiStatus = "";

  if (bmi !== null) {
    if (bmi < 18.5) {
      bmiStatus = "Underweight";
    } else if (bmi < 25) {
      bmiStatus = "Normal range";
    } else if (bmi < 30) {
      bmiStatus = "Overweight";
    } else {
      bmiStatus = "Obesity range";
    }
  }

  return (
    <main className="wellness-page min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* =====================================================
            HEADER
        ====================================================== */}

        <div className="mb-6">
          <p className="text-sm font-medium text-emerald-600">
            Wellness Club
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Member Profile
          </h1>

          <p className="mt-2 text-gray-600">
            Complete wellness profile, progress and history.
          </p>
        </div>

        {/* =====================================================
            MEMBER SELECTOR
        ====================================================== */}

        <div className="wellness-glass rounded-2xl p-5">
          <form method="GET">
            <label className="block text-sm font-medium text-gray-700">
              Select Member
            </label>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <select
                name="member"
                defaultValue={selectedMember.id}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              >
                {members.map((member) => (
                  <option
                    key={member.id}
                    value={member.id}
                  >
                    {member.name}
                    {member.member_code
                      ? ` — ${member.member_code}`
                      : ""}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700"
              >
                View Member
              </button>
            </div>
          </form>
        </div>

        {/* =====================================================
            MEMBER HEADER
        ====================================================== */}

        <div className="wellness-glass-strong mt-6 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">

            {/* Member Details */}

            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">

              <ProfilePhoto
                memberId={selectedMember.id}
                currentImage={selectedMember.profile_image}
              />

              <div className="text-center sm:text-left">

                <p className="text-sm font-medium text-emerald-600">
                  Wellness Club Member
                </p>

                <h2 className="mt-1 text-3xl font-bold text-gray-900">
                  {selectedMember.name}
                </h2>

                <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">

                  {selectedMember.member_code && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                      {selectedMember.member_code}
                    </span>
                  )}

                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      selectedMember.active
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {selectedMember.active
                      ? "Active Member"
                      : "Inactive Member"}
                  </span>

                </div>

                <p className="mt-3 text-sm text-gray-500">
                  Joined{" "}
                  {new Date(
                    selectedMember.created_at
                  ).toLocaleDateString()}
                </p>

              </div>
            </div>

            {/* Member Status */}

            <div className="flex flex-col items-center gap-4 sm:flex-row md:items-center">

              {session.role === "CLUB_OWNER" && (
                <div>
                  <form
                    action={toggleMemberStatus.bind(
                      null,
                      selectedMember.id,
                      !selectedMember.active
                    )}
                  >
                    <button
                      type="submit"
                      className={`rounded-xl px-5 py-3 text-sm font-semibold ${
                        selectedMember.active
                          ? "bg-red-50 text-red-700 hover:bg-red-100"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {selectedMember.active
                        ? "Deactivate Member"
                        : "Activate Member"}
                    </button>
                  </form>
                </div>
              )}

            </div>

          </div>
        </div>

        {/* =====================================================
            REFERENCE / SPONSOR
        ====================================================== */}

        <section className="mt-6 grid gap-5 lg:grid-cols-2">

          {/* Sponsor */}

          <div className="wellness-glass rounded-3xl p-6">

            <div>
              <p className="text-sm font-medium text-emerald-600">
                Reference
              </p>

              <h2 className="mt-1 text-2xl font-bold text-gray-900">
                Sponsor
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                The member who referred this member to the club.
              </p>
            </div>

            {sponsor ? (
              <div className="mt-6 flex items-center gap-4 rounded-2xl bg-emerald-50/70 p-4">

                {sponsor.profile_image ? (
                  <img
                    src={sponsor.profile_image}
                    alt={sponsor.name}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-700">
                    {sponsor.name
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">

                  <p className="text-xs font-medium text-emerald-600">
                    Sponsor / Reference
                  </p>

                  <a
                    href={`/members/profile?member=${sponsor.id}`}
                    className="mt-1 block truncate text-lg font-bold text-gray-900 hover:text-emerald-600"
                  >
                    {sponsor.name}
                  </a>

                  <div className="mt-2 flex flex-wrap gap-2">

                    {sponsor.member_code && (
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
                        {sponsor.member_code}
                      </span>
                    )}

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        sponsor.active
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {sponsor.active
                        ? "Active"
                        : "Inactive"}
                    </span>

                  </div>

                </div>

                <a
                  href={`/members/profile?member=${sponsor.id}`}
                  className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50"
                >
                  View
                </a>

              </div>
            ) : hasSponsor && isClubOwner ? (
              <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-400">
                  —
                </div>

                <p className="mt-3 font-semibold text-gray-700">
                  Sponsor belongs to another club
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  Sponsor details are hidden because this member belongs to another club.
                </p>

              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-400">
                  —
                </div>

                <p className="mt-3 font-semibold text-gray-700">
                  No Sponsor
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  This member is a direct member and has no reference.
                </p>

              </div>
            )}

          </div>

          {/* Referred Members */}

          <div className="wellness-glass rounded-3xl p-6">

            <div>
              <p className="text-sm font-medium text-emerald-600">
                Network
              </p>

              <h2 className="mt-1 text-2xl font-bold text-gray-900">
                Members Referred
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Members who joined using this member as their reference.
              </p>
            </div>

            {referredMembers.length > 0 ? (
              <div className="mt-6 space-y-3">

                {referredMembers.map(
                  (referredMember) => (
                    <div
                      key={referredMember.id}
                      className="flex items-center gap-3 rounded-2xl bg-white/80 p-3"
                    >

                      {referredMember.profile_image ? (
                        <img
                          src={referredMember.profile_image}
                          alt={referredMember.name}
                          className="h-12 w-12 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                          {referredMember.name
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">

                        <a
                          href={`/members/profile?member=${referredMember.id}`}
                          className="block truncate font-semibold text-gray-900 hover:text-emerald-600"
                        >
                          {referredMember.name}
                        </a>

                        <div className="mt-1 flex flex-wrap gap-2">

                          {referredMember.member_code && (
                            <span className="text-xs font-medium text-emerald-600">
                              {referredMember.member_code}
                            </span>
                          )}

                          <span
                            className={`text-xs font-medium ${
                              referredMember.active
                                ? "text-green-600"
                                : "text-gray-500"
                            }`}
                          >
                            •{" "}
                            {referredMember.active
                              ? "Active"
                              : "Inactive"}
                          </span>

                        </div>

                      </div>

                      <a
                        href={`/members/profile?member=${referredMember.id}`}
                        className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        View
                      </a>

                    </div>
                  )
                )}

              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-400">
                  0
                </div>

                <p className="mt-3 font-semibold text-gray-700">
                  No referred members
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  No members have selected this member as their sponsor yet.
                </p>

              </div>
            )}

          </div>

        </section>

        {/* =====================================================
            MEMBER INFORMATION
        ====================================================== */}

        <div className="mt-6 grid gap-5 md:grid-cols-4">

          <div className="wellness-glass rounded-2xl p-5">
            <p className="text-sm text-gray-500">
              Phone
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {selectedMember.phone || "-"}
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-5">
            <p className="text-sm text-gray-500">
              Age
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {selectedMember.age || "-"}
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-5">
            <p className="text-sm text-gray-500">
              Gender
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {selectedMember.gender || "-"}
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-5">
            <p className="text-sm text-gray-500">
              Member ID
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {selectedMember.member_code || "-"}
            </p>
          </div>

        </div>

        {/* =====================================================
            SUMMARY CARDS
        ====================================================== */}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Total Visits
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {totalVisits}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Recorded visits
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Total Paid
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              ₹{totalPaid.toFixed(2)}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Recorded payments
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Current Weight
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {latestWeight !== null
                ? `${latestWeight} kg`
                : "-"}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Latest measurement
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              BMI
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {bmi !== null
                ? bmi.toFixed(1)
                : "-"}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {bmiStatus || "No BMI data"}
            </p>
          </div>

        </div>

        {/* =====================================================
            NUTRITION PLAN
        ====================================================== */}

        <section className="wellness-glass mt-8 rounded-3xl p-6 sm:p-8">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <p className="text-sm font-medium text-emerald-600">
                Nutrition
              </p>

              <h2 className="mt-1 text-2xl font-bold text-gray-900">
                Nutrition Plan
              </h2>

              <p className="mt-2 text-sm text-gray-600">
                The Club Owner can decide the nutrition type,
                duration and start date.
              </p>
            </div>

            {currentNutritionPlan && (
              <div
                className={`rounded-2xl px-5 py-4 text-center ${
                  nutritionPlanStatus === "Active"
                    ? "bg-emerald-50"
                    : nutritionPlanStatus === "Ending Soon"
                    ? "bg-amber-50"
                    : nutritionPlanStatus === "Upcoming"
                    ? "bg-blue-50"
                    : "bg-gray-100"
                }`}
              >
                <p className="text-xs font-medium text-gray-500">
                  Plan Status
                </p>

                <p
                  className={`mt-1 font-bold ${
                    nutritionPlanStatus === "Active"
                      ? "text-emerald-700"
                      : nutritionPlanStatus === "Ending Soon"
                      ? "text-amber-700"
                      : nutritionPlanStatus === "Upcoming"
                      ? "text-blue-700"
                      : "text-gray-600"
                  }`}
                >
                  {nutritionPlanStatus}
                </p>
              </div>
            )}

          </div>

          {/* Current Plan */}

          {currentNutritionPlan ? (
            <div className="mt-6 grid gap-5 lg:grid-cols-3">

              <div className="rounded-2xl bg-emerald-50/80 p-5 lg:col-span-2">

                <p className="text-sm font-medium text-gray-500">
                  Current Nutrition
                </p>

                <p className="mt-2 text-sm font-medium text-emerald-700">
                  {currentNutritionPlan.nutrition_set}
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">

                  <div className="rounded-xl bg-white/80 p-4">
                    <p className="text-xs text-gray-500">
                      Duration
                    </p>

                    <p className="mt-1 font-bold text-gray-900">
                      {currentNutritionPlan.duration_days} days
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/80 p-4">
                    <p className="text-xs text-gray-500">
                      Start Date
                    </p>

                    <p className="mt-1 font-bold text-gray-900">
                      {String(
                        currentNutritionPlan.start_date
                      ).slice(0, 10)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/80 p-4">
                    <p className="text-xs text-gray-500">
                      End Date
                    </p>

                    <p className="mt-1 font-bold text-gray-900">
                      {String(
                        currentNutritionPlan.end_date
                      ).slice(0, 10)}
                    </p>
                  </div>

                </div>

                {currentNutritionPlan.notes && (
                  <div className="mt-4 rounded-xl bg-white/70 p-4">
                    <p className="text-xs text-gray-500">
                      Notes
                    </p>

                    <p className="mt-1 text-sm text-gray-800">
                      {currentNutritionPlan.notes}
                    </p>
                  </div>
                )}

              </div>

              {/* Days Remaining */}

              <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-6 text-center shadow-sm">

                <p className="text-sm font-medium text-gray-500">
                  Days Remaining
                </p>

                <p
                  className={`mt-3 text-5xl font-bold ${
                    nutritionDaysRemaining === 0
                      ? "text-gray-500"
                      : nutritionDaysRemaining !== null &&
                        nutritionDaysRemaining <= 3
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {nutritionDaysRemaining ?? 0}
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  {nutritionDaysRemaining === 1
                    ? "day left"
                    : "days left"}
                </p>

              </div>

            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">

              <p className="font-medium text-gray-700">
                No nutrition plan recorded
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Add a nutrition plan for this member below.
              </p>

            </div>
          )}

          {/* Add Nutrition Plan */}

          {session.role === "CLUB_OWNER" && (
            <div className="mt-8 border-t border-gray-200 pt-8">

              <h3 className="text-lg font-bold text-gray-900">
                Add Nutrition Plan
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Set the nutrition arrangement and number of days
                for this member.
              </p>

              <form
                action={addNutritionPlan}
                className="mt-5 grid gap-5 md:grid-cols-2"
              >

                <input
                  type="hidden"
                  name="member_id"
                  value={selectedMember.id}
                />

                {/* Nutrition Type */}

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Nutrition Type
                  </label>

                  <select
                    name="nutrition_type"
                    required
                    className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select nutrition type
                    </option>

                    <option value="CLUB">
                      Club Nutrition Set
                    </option>

                    <option value="OWN">
                      Own Nutrition
                    </option>
                  </select>
                </div>

                {/* Duration */}

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Duration (Days)
                  </label>

                  <input
                    type="number"
                    name="duration_days"
                    min="1"
                    required
                    placeholder="Example: 13"
                    className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Start Date */}

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Start Date
                  </label>

                  <input
                    type="date"
                    name="start_date"
                    required
                    defaultValue={new Date()
                      .toISOString()
                      .slice(0, 10)}
                    className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Nutrition Set */}

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Nutrition Set
                  </label>

                  <input
                    type="text"
                    name="nutrition_set"
                    required
                    placeholder="Example: Basic Wellness Set"
                    className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Submit */}

                <div className="md:col-span-2">

                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700"
                  >
                    + Add Nutrition Plan
                  </button>

                </div>

              </form>
            </div>
          )}

          {/* Nutrition Plan History */}

          {nutritionPlans.length > 0 && (
            <div className="mt-8 border-t border-gray-200 pt-8">

              <h3 className="text-lg font-bold text-gray-900">
                Nutrition Plan History
              </h3>

              <div className="mt-4 overflow-x-auto">

                <table className="w-full min-w-[700px]">

                  <thead>
                    <tr className="wellness-table-header">

                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Nutrition
                      </th>

                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Duration
                      </th>

                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Start
                      </th>

                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        End
                      </th>

                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Notes
                      </th>

                    </tr>
                  </thead>

                  <tbody>

                    {nutritionPlans.map((plan) => (
                      <tr
                        key={plan.id}
                        className="wellness-table-row"
                      >

                        <td className="px-4 py-4 text-sm font-semibold text-gray-900">

                          <div>
                            {plan.nutrition_type}
                          </div>

                          <div className="text-xs font-normal text-emerald-600">
                            {plan.nutrition_set}
                          </div>

                          <div
                            className={`mt-1 text-xs font-semibold ${
                              String(plan.plan_status) === "Active"
                                ? "text-emerald-600"
                                : String(plan.plan_status) === "Ending Soon"
                                ? "text-amber-600"
                                : String(plan.plan_status) === "Upcoming"
                                ? "text-blue-600"
                                : "text-gray-500"
                            }`}
                          >
                            {String(plan.plan_status)}
                          </div>

                        </td>

                        <td className="px-4 py-4 text-sm text-gray-700">
                          {plan.duration_days} days
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-700">
                          {String(
                            plan.start_date
                          ).slice(0, 10)}
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-700">
                          {String(
                            plan.end_date
                          ).slice(0, 10)}
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-500">
                          {plan.notes || "-"}
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>
            </div>
          )}

        </section>

        {/* =====================================================
            MEASUREMENTS AND PROGRESS
        ====================================================== */}

        <section className="wellness-glass mt-8 rounded-3xl p-6 sm:p-8">

          <div>
            <p className="text-sm font-medium text-emerald-600">
              Progress Tracking
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Measurements & Progress
            </h2>
          </div>

          <div className="mt-6">
            <ProgressChart
              measurements={measurements}
            />
          </div>

          {/* Latest Measurement */}

          {latestMeasurement && (
            <div className="mt-8">

              <h3 className="text-lg font-bold text-gray-900">
                Latest Measurements
              </h3>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Weight
                  </p>

                  <p className="mt-1 font-bold text-gray-900">
                    {latestMeasurement.weight ?? "-"} kg
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Height
                  </p>

                  <p className="mt-1 font-bold text-gray-900">
                    {latestMeasurement.height ?? "-"} cm
                  </p>
                </div>

              </div>

            </div>
          )}

          {/* Measurement History */}

          <div className="mt-8 overflow-x-auto">

            <h3 className="mb-4 text-lg font-bold text-gray-900">
              Measurement History
            </h3>

            {measurements.length > 0 ? (
              <table className="w-full min-w-[500px]">

                <thead>
                  <tr className="wellness-table-header">

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Weight
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Height
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {[...measurements]
                    .reverse()
                    .map((measurement) => (
                      <tr
                        key={measurement.id}
                        className="wellness-table-row"
                      >

                        <td className="px-4 py-4 text-sm text-gray-700">
                          {new Date(
                            measurement.measurement_date
                          ).toLocaleDateString()}
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-700">
                          {measurement.weight ?? "-"} kg
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-700">
                          {measurement.height ?? "-"} cm
                        </td>

                      </tr>
                    ))}

                </tbody>

              </table>
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-gray-500">
                No measurements recorded yet.
              </div>
            )}

          </div>

        </section>

        {/* =====================================================
            WEEKLY BODY PROGRESS
        ====================================================== */}

        <BodyProgress
          memberId={selectedMember.id}
          photos={bodyProgressPhotos}
        />

        {/* =====================================================
            PAYMENT HISTORY
        ====================================================== */}

        <section className="wellness-glass mt-8 rounded-3xl p-6 sm:p-8">

          <div>
            <p className="text-sm font-medium text-emerald-600">
              Payments
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Payment History
            </h2>
          </div>

          {payments.length > 0 ? (
            <div className="mt-6 overflow-x-auto">

              <table className="w-full min-w-[700px]">

                <thead>
                  <tr className="wellness-table-header">

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Amount
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Method
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Notes
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="wellness-table-row"
                    >

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {new Date(
                          payment.payment_date
                        ).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-4 text-sm font-semibold text-gray-900">
                        ₹
                        {Number(
                          payment.amount
                        ).toFixed(2)}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {payment.payment_method || "-"}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-500">
                        {payment.notes || "-"}
                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-gray-500">
              No payments recorded yet.
            </div>
          )}

        </section>

        {/* =====================================================
            VISIT HISTORY
        ====================================================== */}

        <section className="wellness-glass mt-8 rounded-3xl p-6 sm:p-8">

          <div>
            <p className="text-sm font-medium text-emerald-600">
              Daily Visits
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Member Visit History
            </h2>
          </div>

          {visits.length > 0 ? (
            <div className="mt-6 overflow-x-auto">

              <table className="w-full min-w-[1000px]">

                <thead>
                  <tr className="wellness-table-header">

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Health Condition
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Health Status Review
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Weight Before
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Weight After
                    </th>

                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Notes
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {visits.map((visit) => (
                    <tr
                      key={visit.id}
                      className="wellness-table-row"
                    >

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {new Date(
                          visit.visit_date
                        ).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {visit.health_condition || "-"}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {visit.health_status_review || "-"}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {visit.weight_before
                          ? `${visit.weight_before} kg`
                          : "-"}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-700">
                        {visit.weight_after
                          ? `${visit.weight_after} kg`
                          : "-"}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-500">
                        {visit.notes || "-"}
                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-gray-500">
              No visits recorded yet.
            </div>
          )}

        </section>

        {/* =====================================================
            FOOTER
        ====================================================== */}

        <div className="py-8 text-center text-sm text-gray-500">
          Wellness Club Management System
        </div>

      </div>
    </main>
  );
}