import { sql } from "@/app/lib/db";
import StatusRefresh from "./status-refresh";

type CheckInStatusPageProps = {
  searchParams: Promise<{
    request?: string;
    already?: string;
    member?: string;
  }>;
};

export default async function CheckInStatusPage({
  searchParams,
}: CheckInStatusPageProps) {
  const params = await searchParams;

  const requestId = params.request?.trim();
  const alreadyCheckedIn = params.already === "true";
  const memberId = params.member?.trim();

  /*
   * ALREADY CHECKED IN
   *
   * This happens when a member scans the club QR again
   * after their visit has already been recorded today.
   */
  if (alreadyCheckedIn && memberId) {
    const members = await sql`
      SELECT
        members.id,
        members.name,
        members.member_code,
        members.profile_image,
        clubs.name AS club_name,
        clubs.club_code
      FROM members
      JOIN clubs
        ON members.club_id = clubs.id
      WHERE members.id = ${memberId}
      LIMIT 1
    `;

    const member = members[0];

    if (!member) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-3xl">
              !
            </div>

            <h1 className="mt-5 text-2xl font-bold text-gray-900">
              Member Not Found
            </h1>

            <p className="mt-3 text-gray-500">
              We could not find this member.
            </p>
          </div>
        </main>
      );
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md">

          {/* Header */}
          <div className="text-center">
            <p className="text-sm font-medium text-emerald-600">
              Wellness Club
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              Check-in Status
            </h1>
          </div>

          {/* Main Card */}
          <div className="mt-8 rounded-3xl bg-white p-6 text-center shadow-xl sm:p-8">

            {/* Member Photo */}
            {member.profile_image ? (
              <img
                src={member.profile_image}
                alt={member.name}
                className="mx-auto h-28 w-28 rounded-full object-cover ring-4 ring-emerald-50"
              />
            ) : (
              <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-emerald-100 text-4xl font-bold text-emerald-700 ring-4 ring-emerald-50">
                {member.name
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </div>
            )}

            {/* Member Name */}
            <h2 className="mt-5 text-xl font-bold text-gray-900">
              {member.name}
            </h2>

            <p className="mt-1 text-sm font-semibold text-emerald-600">
              {member.member_code}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {member.club_name}
            </p>

            {/* Already Checked In */}
            <div className="mt-8 rounded-2xl bg-emerald-50 p-6">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl font-bold text-emerald-600">
                ✓
              </div>

              <h3 className="mt-4 text-xl font-bold text-emerald-800">
                Already Checked In
              </h3>

              <p className="mt-2 text-sm leading-6 text-emerald-700">
                Your visit has already been recorded for today.
              </p>

              <p className="mt-3 text-xs text-emerald-600">
                You do not need to check in again.
              </p>

            </div>

            {/* Today's Date */}
            <div className="mt-5 rounded-2xl bg-gray-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Today
              </p>

              <p className="mt-1 font-semibold text-gray-900">
                {new Date().toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>

            {/* Back to Club Check-in */}
            <a
              href={`/check-in?club=${encodeURIComponent(
                member.club_code
              )}`}
              className="mt-5 flex w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Back to Club Check-in
            </a>

          </div>

        </div>
      </main>
    );
  }

  if (!requestId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold text-gray-900">
            Check-in Status
          </h1>

          <p className="mt-3 text-gray-500">
            No check-in request was provided.
          </p>
        </div>
      </main>
    );
  }

  const requests = await sql`
    SELECT
      check_in_requests.id,
      check_in_requests.member_id,
      check_in_requests.status,
      check_in_requests.request_date,
      check_in_requests.request_time,
      check_in_requests.approved_at,
      check_in_requests.rejection_reason,

      members.name AS member_name,
      members.member_code,
      members.profile_image,

      clubs.name AS club_name,
      clubs.club_code

    FROM check_in_requests

    JOIN members
      ON check_in_requests.member_id = members.id

    JOIN clubs
      ON check_in_requests.club_id = clubs.id

    WHERE check_in_requests.id = ${requestId}

    LIMIT 1
  `;

  const request = requests[0];

  if (!request) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-3xl">
            !
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            Request Not Found
          </h1>

          <p className="mt-3 text-gray-500">
            This check-in request could not be found.
          </p>
        </div>
      </main>
    );
  }

  /*
   * Get the member's latest/current nutrition plan.
   *
   * PostgreSQL calculates the remaining days so that
   * the value stays accurate automatically.
   */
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

    WHERE member_id = ${request.member_id}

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

    LIMIT 1
  `;

  const nutritionPlan = nutritionPlans[0];

  const nutritionDaysRemaining = nutritionPlan
    ? Number(nutritionPlan.days_remaining)
    : 0;

  const nutritionStatus = nutritionPlan
    ? String(nutritionPlan.plan_status)
    : "";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-md">

        {/* Header */}
        <div className="text-center">
          <p className="text-sm font-medium text-emerald-600">
            Wellness Club
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Check-in Status
          </h1>
        </div>

        {/* Member Card */}
        <div className="mt-8 rounded-3xl bg-white p-6 text-center shadow-sm">

          {request.profile_image ? (
            <img
              src={request.profile_image}
              alt={request.member_name}
              className="mx-auto h-28 w-28 rounded-full object-cover ring-4 ring-emerald-50"
            />
          ) : (
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-emerald-100 text-4xl font-bold text-emerald-700 ring-4 ring-emerald-50">
              {request.member_name
                .trim()
                .charAt(0)
                .toUpperCase()}
            </div>
          )}

          <h2 className="mt-5 text-xl font-bold text-gray-900">
            {request.member_name}
          </h2>

          <p className="mt-1 text-sm font-semibold text-emerald-600">
            {request.member_code}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            {request.club_name}
          </p>

          {/* PENDING */}
          {request.status === "PENDING" && (
            <>
              <div className="mt-8 rounded-2xl bg-amber-50 p-6">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-2xl">
                  ⏳
                </div>

                <h3 className="mt-4 text-xl font-bold text-amber-800">
                  Waiting for approval
                </h3>

                <p className="mt-2 text-sm text-amber-700">
                  Your check-in request has been sent to the club.
                </p>

                <p className="mt-2 text-xs text-amber-600">
                  Please wait for the club owner to approve your visit.
                </p>
              </div>

              <StatusRefresh requestId={request.id} />
            </>
          )}

          {/* APPROVED */}
          {request.status === "APPROVED" && (
            <>
              <div className="mt-8 rounded-2xl bg-emerald-50 p-6">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl">
                  ✓
                </div>

                <h3 className="mt-4 text-xl font-bold text-emerald-800">
                  Check-in approved
                </h3>

                <p className="mt-2 text-sm text-emerald-700">
                  Your visit has been successfully recorded.
                </p>

                {request.approved_at && (
                  <p className="mt-2 text-xs text-emerald-600">
                    Approved at{" "}
                    {new Date(
                      request.approved_at
                    ).toLocaleTimeString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>

              {/* Nutrition */}
              {nutritionPlan && (
                <div className="mt-5 rounded-2xl border border-gray-100 bg-white p-6 text-left shadow-sm">
                  <h3 className="text-lg font-bold text-gray-900">
                    Nutrition Plan
                  </h3>

                  <div className="mt-5 space-y-4">

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        Nutrition Set
                      </p>

                      <p className="mt-1 font-semibold text-gray-900">
                        {nutritionPlan.nutrition_set ||
                          nutritionPlan.nutrition_type ||
                          "Nutrition Plan"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        Days Remaining
                      </p>

                      <p className="mt-1 text-2xl font-bold text-emerald-600">
                        {nutritionDaysRemaining}{" "}
                        {nutritionDaysRemaining === 1
                          ? "day"
                          : "days"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        Status
                      </p>

                      <div className="mt-1">
                        {nutritionStatus === "Active" && (
                          <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">
                            Active
                          </span>
                        )}

                        {nutritionStatus === "Ending Soon" && (
                          <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
                            Ending Soon
                          </span>
                        )}

                        {nutritionStatus === "Upcoming" && (
                          <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                            Upcoming
                          </span>
                        )}

                        {nutritionStatus === "Expired" && (
                          <span className="inline-flex rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700">
                            Expired
                          </span>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* No Nutrition Plan */}
              {!nutritionPlan && (
                <div className="mt-5 rounded-2xl bg-gray-50 p-5 text-center">
                  <p className="text-sm text-gray-500">
                    No nutrition plan is currently assigned.
                  </p>
                </div>
              )}
            </>
          )}

          {/* REJECTED */}
          {request.status === "REJECTED" && (
            <div className="mt-8 rounded-2xl bg-red-50 p-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-2xl">
                ✕
              </div>

              <h3 className="mt-4 text-xl font-bold text-red-800">
                Check-in rejected
              </h3>

              <p className="mt-2 text-sm text-red-700">
                Your check-in request was not approved.
              </p>

              {request.rejection_reason && (
                <div className="mt-4 rounded-xl bg-white p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Reason
                  </p>

                  <p className="mt-1 text-sm text-gray-700">
                    {request.rejection_reason}
                  </p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Request Details */}
        <div className="mt-5 rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-gray-900">
            Request Details
          </h3>

          <div className="mt-4 space-y-3 text-sm">

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">
                Date
              </span>

              <span className="font-medium text-gray-900">
                {new Date(
                  request.request_date
                ).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">
                Status
              </span>

              <span className="font-semibold text-gray-900">
                {request.status}
              </span>
            </div>

          </div>
        </div>

        {/* Back to Club Check-in */}
        <a
          href={`/check-in?club=${encodeURIComponent(
            request.club_code
          )}`}
          className="mt-5 flex w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Back to Club Check-in
        </a>

      </div>
    </main>
  );
}

