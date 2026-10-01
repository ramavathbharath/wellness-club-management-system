import { requireAuth } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import {
  addVisit,
  deleteVisit,
  approveCheckInRequest,
  rejectCheckInRequest,
} from "@/app/lib/actions";

export default async function VisitsPage() {
  const session = await requireAuth();

  const role = session.role;

  const isHead = role === "HEAD";
  const isClubOwner = role === "CLUB_OWNER";
  const isMember = role === "MEMBER";

  /*
   * =====================================================
   * CLUBS OWNED BY CURRENT CLUB OWNER
   *
   * Used only to determine which visits the owner can
   * modify.
   * =====================================================
   */

  const ownedClubs = isClubOwner
    ? await sql`
        SELECT id
        FROM clubs
        WHERE owner_id = ${session.id}
      `
    : [];

  const ownedClubIds = new Set(
    ownedClubs.map((club) => club.id)
  );

  /*
   * =====================================================
   * ALL MEMBERS
   *
   * Everyone can view the members for visit information.
   *
   * Only CLUB_OWNER can use this list for creating a
   * manual visit, and only for their own club.
   * =====================================================
   */

  const members = await sql`
    SELECT
      members.id,
      members.name,
      members.member_code,
      members.club_id,
      clubs.name AS club_name
    FROM members
    INNER JOIN clubs
      ON members.club_id = clubs.id
    ORDER BY members.name ASC
  `;

  /*
   * =====================================================
   * ALL VISITS
   *
   * HEAD       -> all
   * CLUB_OWNER -> all
   * MEMBER     -> all
   * =====================================================
   */

  const visits = await sql`
    SELECT
      visits.id,
      members.id AS member_id,
      members.name AS member_name,
      members.member_code,
      members.club_id,
      clubs.name AS club_name,
      visits.visit_date,
      visits.visit_source,
      visits.health_condition,
      visits.health_status_review,
      visits.weight_before,
      visits.weight_after,
      visits.notes
    FROM visits
    INNER JOIN members
      ON visits.member_id = members.id
    INNER JOIN clubs
      ON members.club_id = clubs.id
    ORDER BY visits.visit_date DESC, visits.id DESC
  `;

  /*
   * =====================================================
   * TODAY'S CHECK-INS
   *
   * Everyone can view today's check-ins.
   * =====================================================
   */

  const todayCheckIns = await sql`
    SELECT
      visits.id,
      members.id AS member_id,
      members.name AS member_name,
      members.member_code,
      members.club_id,
      clubs.name AS club_name,
      visits.visit_source,
      visits.visit_date
    FROM visits
    INNER JOIN members
      ON visits.member_id = members.id
    INNER JOIN clubs
      ON members.club_id = clubs.id
    WHERE visits.visit_date = CURRENT_DATE
    ORDER BY visits.id DESC
  `;

  /*
   * =====================================================
   * PENDING QR CHECK-IN REQUESTS
   *
   * Only CLUB_OWNER needs to see these because only a
   * club owner can approve/reject operational requests.
   *
   * Requests are limited to the owner's clubs.
   * =====================================================
   */

  const pendingCheckIns = isClubOwner
    ? await sql`
        SELECT
          check_in_requests.id,
          check_in_requests.request_date,
          check_in_requests.request_time,
          members.id AS member_id,
          members.name AS member_name,
          members.member_code,
          members.profile_image,
          members.club_id,
          clubs.name AS club_name
        FROM check_in_requests
        INNER JOIN members
          ON check_in_requests.member_id = members.id
        INNER JOIN clubs
          ON check_in_requests.club_id = clubs.id
        WHERE check_in_requests.status = 'PENDING'
          AND clubs.owner_id = ${session.id}
        ORDER BY check_in_requests.request_time ASC
      `
    : [];

  const totalToday = todayCheckIns.length;

  const qrToday = todayCheckIns.filter(
    (visit) => visit.visit_source === "QR"
  ).length;

  const manualToday = todayCheckIns.filter(
    (visit) => visit.visit_source !== "QR"
  ).length;

  /*
   * =====================================================
   * OWNER MANUAL-VISIT MEMBERS
   *
   * Only members belonging to the owner's club can be
   * selected for a manually recorded visit.
   * =====================================================
   */

  const ownerMembers = isClubOwner
    ? members.filter((member) =>
        ownedClubIds.has(member.club_id)
      )
    : [];

  return (
    <main className="wellness-page min-h-screen px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">

        {/* ================================================= */}
        {/* PAGE HEADER                                       */}
        {/* ================================================= */}

        <div className="mb-8">

          <p className="text-sm font-medium text-emerald-600">
            Wellness Club
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Daily Visits
          </h1>

          <p className="mt-2 text-gray-500">
            {isHead
              ? "View all member visits and check-in activity across the organization."
              : isClubOwner
              ? "Monitor all visits and manage visits for members belonging to your club."
              : "View Wellness Club member visits and check-in activity."}
          </p>

        </div>

        {/* ================================================= */}
        {/* ROLE INFORMATION                                  */}
        {/* ================================================= */}

        {isHead && (
          <div className="mb-8 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm text-blue-800">
            <span className="font-semibold">
              HEAD — View Only:
            </span>{" "}
            You can view all visits and check-in activity,
            but you cannot modify club operational data.
          </div>
        )}

        {isClubOwner && (
          <div className="mb-8 rounded-xl border border-emerald-100 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
            <span className="font-semibold">
              CLUB OWNER:
            </span>{" "}
            You can view all visits. You can add, approve,
            reject and delete visits belonging to your club.
          </div>
        )}

        {isMember && (
          <div className="mb-8 rounded-xl border border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-700">
            <span className="font-semibold">
              MEMBER — View Only:
            </span>{" "}
            You can view visit and check-in information,
            but you cannot modify visit records.
          </div>
        )}

        {/* ================================================= */}
        {/* PENDING QR CHECK-INS                              */}
        {/* ================================================= */}

        {isClubOwner && (
          <section className="mb-10">

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">

              <div>

                <div className="flex items-center gap-3">

                  <h2 className="text-2xl font-bold text-gray-900">
                    Pending Check-ins
                  </h2>

                  {pendingCheckIns.length > 0 && (
                    <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-amber-500 px-2 text-xs font-bold text-white">
                      {pendingCheckIns.length}
                    </span>
                  )}

                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Review QR check-in requests before recording
                  today&apos;s visit.
                </p>

              </div>

              {pendingCheckIns.length > 0 && (
                <span className="inline-flex w-fit items-center rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
                  {pendingCheckIns.length === 1
                    ? "1 request waiting"
                    : `${pendingCheckIns.length} requests waiting`}
                </span>
              )}

            </div>

            {pendingCheckIns.length === 0 ? (

              <div className="rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-600">
                  ✓
                </div>

                <h3 className="mt-4 text-lg font-bold text-gray-900">
                  All caught up
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                  There are no pending member check-ins right
                  now. New QR requests will appear here
                  automatically.
                </p>

              </div>

            ) : (

              <div className="grid gap-5 md:grid-cols-2">

                {pendingCheckIns.map((request) => (

                  <div
                    key={request.id}
                    className="overflow-hidden rounded-3xl border border-amber-100 bg-white shadow-sm transition hover:shadow-md"
                  >

                    <div className="flex items-center justify-between bg-amber-50 px-5 py-3">

                      <div className="flex items-center gap-2">

                        <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500" />

                        <span className="text-sm font-semibold text-amber-800">
                          Waiting for approval
                        </span>

                      </div>

                      <span className="text-xs font-medium text-amber-600">
                        Today
                      </span>

                    </div>

                    <div className="p-5 sm:p-6">

                      <div className="flex items-center gap-4">

                        {request.profile_image ? (

                          <img
                            src={request.profile_image}
                            alt={request.member_name}
                            className="h-20 w-20 shrink-0 rounded-full object-cover ring-4 ring-emerald-50"
                          />

                        ) : (

                          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700 ring-4 ring-emerald-50">
                            {request.member_name
                              .trim()
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                        )}

                        <div className="min-w-0">

                          <h3 className="truncate text-xl font-bold text-gray-900">
                            {request.member_name}
                          </h3>

                          <p className="mt-1 text-sm font-semibold text-emerald-600">
                            {request.member_code}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {request.club_name}
                          </p>

                        </div>

                      </div>

                      <div className="mt-6 grid grid-cols-2 gap-3">

                        <div className="rounded-2xl bg-gray-50 p-4">

                          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Requested
                          </p>

                          <p className="mt-1 font-semibold text-gray-900">
                            {new Date(
                              request.request_time
                            ).toLocaleTimeString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>

                        </div>

                        <div className="rounded-2xl bg-gray-50 p-4">

                          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Type
                          </p>

                          <p className="mt-1 font-semibold text-gray-900">
                            QR Check-in
                          </p>

                        </div>

                      </div>

                      <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/60 p-4">

                        <p className="text-sm leading-6 text-amber-800">

                          <span className="font-semibold">
                            {request.member_name}
                          </span>{" "}
                          has requested today&apos;s club
                          check-in.

                        </p>

                      </div>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">

                        <form
                          action={approveCheckInRequest.bind(
                            null,
                            request.id
                          )}
                        >

                          <button
                            type="submit"
                            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
                          >
                            ✓ Approve Check-in
                          </button>

                        </form>

                        <form
                          action={rejectCheckInRequest.bind(
                            null,
                            request.id
                          )}
                        >

                          <button
                            type="submit"
                            className="flex min-h-12 w-full items-center justify-center rounded-xl border border-red-200 bg-red-50 px-5 py-3 font-semibold text-red-700 transition hover:bg-red-100 active:scale-[0.98]"
                          >
                            ✕ Reject
                          </button>

                        </form>

                      </div>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </section>
        )}

        {/* ================================================= */}
        {/* TODAY'S CHECK-INS                                */}
        {/* ================================================= */}

        <section className="mb-10">

          <div className="mb-4">

            <h2 className="text-2xl font-bold text-gray-900">
              Today&apos;s Check-ins
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Members who have visited the club today.
            </p>

          </div>

          <div className="grid gap-4 md:grid-cols-3">

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

              <p className="text-sm font-medium text-gray-500">
                Total Check-ins
              </p>

              <p className="mt-2 text-3xl font-bold text-gray-900">
                {totalToday}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Members today
              </p>

            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6 shadow-sm">

              <p className="text-sm font-medium text-emerald-700">
                QR Check-ins
              </p>

              <p className="mt-2 text-3xl font-bold text-emerald-700">
                {qrToday}
              </p>

              <p className="mt-1 text-sm text-emerald-600">
                Approved QR check-ins
              </p>

            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

              <p className="text-sm font-medium text-gray-500">
                Manual Visits
              </p>

              <p className="mt-2 text-3xl font-bold text-gray-900">
                {manualToday}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Manually recorded
              </p>

            </div>

          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="border-b border-gray-100 px-6 py-4">

              <h3 className="font-semibold text-gray-900">
                Today&apos;s Members
              </h3>

            </div>

            {todayCheckIns.length === 0 ? (

              <div className="p-8 text-center text-gray-500">
                No members have checked in today.
              </div>

            ) : (

              <div className="divide-y divide-gray-100">

                {todayCheckIns.map((visit) => (

                  <div
                    key={visit.id}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >

                    <div>

                      <p className="font-semibold text-gray-900">
                        {visit.member_name}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {visit.member_code}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {visit.club_name}
                      </p>

                    </div>

                    <div>

                      {visit.visit_source === "QR" ? (

                        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                          QR Check-in
                        </span>

                      ) : (

                        <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                          Manual
                        </span>

                      )}

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

        </section>

        {/* ================================================= */}
        {/* RECORD NEW VISIT                                  */}
        {/* CLUB OWNER ONLY                                   */}
        {/* ================================================= */}

        {isClubOwner && (
          <section className="mb-10">

            <form
              action={addVisit}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm md:p-8"
            >

              <h2 className="text-xl font-semibold text-gray-900">
                Record New Visit
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Record a manual visit for a member belonging
                to your club.
              </p>

              <div className="mt-6">

                <label className="block text-sm font-semibold text-gray-700">
                  Select Member
                </label>

                <select
                  name="member_id"
                  required
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                >

                  <option value="">
                    Select a member
                  </option>

                  {ownerMembers.map((member) => (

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

              </div>

              <div className="mt-6">

                <label className="block text-sm font-semibold text-gray-700">
                  Visit Date
                </label>

                <input
                  type="date"
                  name="visit_date"
                  required
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                />

              </div>

              <div className="mt-6">

                <label className="block text-sm font-semibold text-gray-700">
                  Health Condition
                </label>

                <input
                  type="text"
                  name="health_condition"
                  placeholder="Example: Good, Diabetes, BP, etc."
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                />

              </div>

              <div className="mt-6">

                <label className="block text-sm font-semibold text-gray-700">
                  Health Status Review
                </label>

                <textarea
                  name="health_status_review"
                  rows={4}
                  placeholder="Enter the health progress or observations..."
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                />

              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-2">

                <div>

                  <label className="block text-sm font-semibold text-gray-700">
                    Weight Before (kg)
                  </label>

                  <input
                    type="number"
                    step="0.01"
                    name="weight_before"
                    placeholder="Example: 75.50"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                  />

                </div>

                <div>

                  <label className="block text-sm font-semibold text-gray-700">
                    Weight After (kg)
                  </label>

                  <input
                    type="number"
                    step="0.01"
                    name="weight_after"
                    placeholder="Example: 72.80"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                  />

                </div>

              </div>

              <div className="mt-6">

                <label className="block text-sm font-semibold text-gray-700">
                  Notes
                </label>

                <textarea
                  name="notes"
                  rows={4}
                  placeholder="Additional notes..."
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
                />

              </div>

              <div className="mt-8 flex justify-end">

                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  Save Visit
                </button>

              </div>

            </form>

          </section>
        )}

        {/* ================================================= */}
        {/* VISIT HISTORY                                     */}
        {/* ================================================= */}

        <section className="mt-10">

          <div className="mb-4">

            <h2 className="text-2xl font-bold text-gray-900">
              Visit History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Recent member visits and health progress.
            </p>

          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1000px]">

                <thead className="bg-gray-50">

                  <tr>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Member
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Club
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Source
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Health Condition
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Weight Before
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Weight After
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Notes
                    </th>

                    {isClubOwner && (
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                        Actions
                      </th>
                    )}

                  </tr>

                </thead>

                <tbody>

                  {visits.map((visit) => {

                    const canModify =
                      isClubOwner &&
                      ownedClubIds.has(visit.club_id);

                    return (
                      <tr
                        key={visit.id}
                        className="border-t border-gray-100 hover:bg-gray-50"
                      >

                        <td className="px-6 py-4">

                          <p className="font-medium text-gray-900">
                            {visit.member_name}
                          </p>

                          {visit.member_code && (
                            <p className="mt-1 text-xs text-gray-500">
                              {visit.member_code}
                            </p>
                          )}

                        </td>

                        <td className="px-6 py-4 text-gray-600">
                          {visit.club_name}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-gray-600">

                          {new Date(
                            visit.visit_date
                          ).toLocaleDateString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })}

                        </td>

                        <td className="px-6 py-4">

                          {visit.visit_source === "QR" ? (

                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                              QR
                            </span>

                          ) : (

                            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                              Manual
                            </span>

                          )}

                        </td>

                        <td className="px-6 py-4 text-gray-600">
                          {visit.health_condition || "-"}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-gray-600">

                          {visit.weight_before
                            ? `${visit.weight_before} kg`
                            : "-"}

                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-gray-600">

                          {visit.weight_after
                            ? `${visit.weight_after} kg`
                            : "-"}

                        </td>

                        <td className="max-w-xs px-6 py-4 text-gray-600">
                          {visit.notes || "-"}
                        </td>

                        {isClubOwner && (
                          <td className="px-6 py-4">

                            {canModify ? (

                              <form
                                action={deleteVisit.bind(
                                  null,
                                  visit.id
                                )}
                              >

                                <button
                                  type="submit"
                                  className="rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-200"
                                >
                                  Delete
                                </button>

                              </form>

                            ) : (

                              <span className="text-xs text-gray-400">
                                View only
                              </span>

                            )}

                          </td>
                        )}

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>

            {visits.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                No visits recorded yet.
              </div>
            )}

          </div>

        </section>

      </div>
    </main>
  );
}