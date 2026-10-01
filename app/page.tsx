import { redirect } from "next/navigation";
import Link from "next/link";
import { sql } from "@/app/lib/db";
import { requireAuth } from "@/app/lib/require-auth";
import ClubQR from "@/app/ui/club-qr";


export default async function Dashboard() {
  // =====================================================
  // AUTHENTICATION
  // =====================================================

  const session = await requireAuth();

  // This dashboard is for CLUB_OWNER accounts.
  // Members continue to use the member section.
  if (session.role !== "CLUB_OWNER") {
    redirect("/members/profile");
  }

  // =====================================================
  // OWNER'S CLUB
  // =====================================================

  const clubs = await sql`
    SELECT
      id,
      name,
      club_code
    FROM clubs
    WHERE owner_id = ${session.id}
    ORDER BY created_at ASC
  `;

  // =====================================================
  // TOTAL MEMBERS
  // =====================================================

  const memberResult = await sql`
    SELECT COUNT(*)::int AS total
    FROM members
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE clubs.owner_id = ${session.id}
  `;

  const totalMembers = Number(
    memberResult[0]?.total ?? 0
  );

  // =====================================================
  // TODAY'S VISITS
  // =====================================================

  const visitResult = await sql`
    SELECT COUNT(*)::int AS total
    FROM visits
    INNER JOIN members
      ON members.id = visits.member_id
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE
      clubs.owner_id = ${session.id}
      AND visits.visit_date = CURRENT_DATE
  `;

  const todayVisits = Number(
    visitResult[0]?.total ?? 0
  );

  // =====================================================
  // TOTAL PAID
  // =====================================================

  const paymentResult = await sql`
    SELECT
      COUNT(*)::int AS total_payments,
      COALESCE(
        SUM(payments.amount::numeric),
        0
      ) AS total_paid
    FROM payments
    INNER JOIN members
      ON members.id = payments.member_id
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE clubs.owner_id = ${session.id}
  `;

  const totalPaid = Number(
    paymentResult[0]?.total_paid ?? 0
  );

  // =====================================================
  // ACTIVE MEMBERS
  // =====================================================

  const activeMemberResult = await sql`
    SELECT COUNT(*)::int AS total
    FROM members
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE
      clubs.owner_id = ${session.id}
      AND members.active = TRUE
  `;

  const activeMembers = Number(
    activeMemberResult[0]?.total ?? 0
  );

  // =====================================================
  // RECENT MEMBERS
  // =====================================================

  const recentMembers = await sql`
    SELECT
      members.id,
      members.name,
      members.created_at,
      clubs.name AS club_name,

      (
        SELECT COUNT(*)::int
        FROM visits
        WHERE visits.member_id = members.id
      ) AS visit_count,

      (
        SELECT COALESCE(
          SUM(payments.amount::numeric),
          0
        )
        FROM payments
        WHERE payments.member_id = members.id
      ) AS amount_paid

    FROM members

    INNER JOIN clubs
      ON clubs.id = members.club_id

    WHERE clubs.owner_id = ${session.id}

    ORDER BY members.created_at DESC

    LIMIT 5
  `;

  return (
    <main className="wellness-page min-h-screen p-4 sm:p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* ================================================= */}
        {/* PAGE HEADER */}
        {/* ================================================= */}

        <div className="mb-6 sm:mb-8">
          <p className="text-sm font-semibold text-emerald-700">
            Wellness Club
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl md:text-4xl">
            Dashboard
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-700 sm:text-base">
            Manage your Wellness Club members, visits,
            payments and wellness information.
          </p>
        </div>

        {/* ================================================= */}
        {/* OWNER INFORMATION */}
        {/* ================================================= */}

        <div className="mb-6">
          <div className="inline-flex items-center rounded-full border border-white/70 bg-white/60 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm backdrop-blur-md">
            CLUB OWNER — Management View
          </div>
        </div>

        {/* ================================================= */}
        {/* STATISTICS */}
        {/* ================================================= */}

        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 xl:grid-cols-4">

          {/* Total Members */}

          <div className="wellness-glass rounded-3xl p-4 transition duration-200 hover:-translate-y-1 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-600">
                  Total Members
                </p>

                <p className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
                  {totalMembers}
                </p>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100/80 text-xl sm:h-14 sm:w-14 sm:text-2xl">
                👥
              </div>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Members in your club
            </p>
          </div>

          {/* Today's Visits */}

          <div className="wellness-glass rounded-3xl p-4 transition duration-200 hover:-translate-y-1 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-600">
                  Today&apos;s Visits
                </p>

                <p className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
                  {todayVisits}
                </p>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100/80 text-xl sm:h-14 sm:w-14 sm:text-2xl">
                📅
              </div>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Visits in your club today
            </p>
          </div>

          {/* Total Paid */}

          <div className="wellness-glass rounded-3xl p-4 transition duration-200 hover:-translate-y-1 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-600">
                  Total Paid
                </p>

                <p className="mt-3 whitespace-nowrap text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  ₹{totalPaid.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-100/80 text-xl sm:h-14 sm:w-14 sm:text-2xl">
                💰
              </div>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Payments in your club
            </p>
          </div>

          {/* Active Members */}

          <div className="wellness-glass rounded-3xl p-4 transition duration-200 hover:-translate-y-1 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-600">
                  Active Members
                </p>

                <p className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
                  {activeMembers}
                </p>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-100/80 text-xl sm:h-14 sm:w-14 sm:text-2xl">
                🟢
              </div>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Currently active members
            </p>
          </div>

        </div>

        {/* ================================================= */}
        {/* CLUB CHECK-IN QR */}
        {/* ================================================= */}

        <section className="mt-6 sm:mt-8">

          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Club Check-in QR
            </h2>

            <p className="mt-1 text-sm text-gray-600">
              Permanent QR code used by your members for
              club check-ins.
            </p>
          </div>

          {clubs.length === 0 ? (
            <div className="wellness-glass rounded-3xl p-6">
              <p className="text-gray-500">
                No club is connected to your account.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {clubs.map((club) => (
                <div key={club.id}>
                  {club.club_code ? (
                    <ClubQR
                      clubCode={club.club_code}
                      clubName={club.name}
                    />
                  ) : (
                    <div className="wellness-glass rounded-3xl p-6">
                      <h3 className="text-lg font-bold text-gray-900">
                        {club.name}
                      </h3>

                      <p className="mt-2 text-sm text-gray-500">
                        This club does not have a check-in
                        code yet.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        </section>

        {/* ================================================= */}
        {/* QUICK ACTIONS */}
        {/* ================================================= */}

        <div className="wellness-glass mt-6 rounded-3xl p-5 sm:mt-8 sm:p-7">

          <div>
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Quick Actions
            </h2>

            <p className="mt-1 text-sm text-gray-600">
              Frequently used Wellness Club actions.
            </p>
          </div>

          <div className="mt-5 grid gap-4 md:mt-6 md:grid-cols-3">

            {/* Add Member */}

            <Link
              href="/members/new"
              className="rounded-2xl border border-white/70 bg-white/55 p-5 backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:bg-white/75 sm:p-6"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-xl">
                👤
              </div>

              <p className="mt-4 text-lg font-bold text-gray-900">
                Add Member
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-600">
                Register a new Wellness Club member.
              </p>

              <p className="mt-4 text-sm font-bold text-emerald-700">
                Add member →
              </p>
            </Link>

            {/* Record Visit */}

            <Link
              href="/visits"
              className="rounded-2xl border border-white/70 bg-white/55 p-5 backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:bg-white/75 sm:p-6"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-xl">
                📅
              </div>

              <p className="mt-4 text-lg font-bold text-gray-900">
                Record Visit
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-600">
                Record a member&apos;s daily visit and
                health details.
              </p>

              <p className="mt-4 text-sm font-bold text-blue-700">
                Record visit →
              </p>
            </Link>

            {/* Record Payment */}

            <Link
              href="/payments"
              className="rounded-2xl border border-white/70 bg-white/55 p-5 backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:bg-white/75 sm:p-6"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-xl">
                💳
              </div>

              <p className="mt-4 text-lg font-bold text-gray-900">
                Record Payment
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-600">
                Record a member payment.
              </p>

              <p className="mt-4 text-sm font-bold text-purple-700">
                Record payment →
              </p>
            </Link>

          </div>
        </div>

        {/* ================================================= */}
        {/* RECENT MEMBERS */}
        {/* ================================================= */}

        <div className="wellness-glass mt-6 overflow-hidden rounded-3xl sm:mt-8">

          <div className="flex flex-col gap-3 border-b border-white/60 px-5 py-5 sm:px-7 sm:py-6 md:flex-row md:items-center md:justify-between">

            <div>
              <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
                Recent Members
              </h2>

              <p className="mt-1 text-sm text-gray-600">
                Recently registered members in your club.
              </p>
            </div>

            <Link
              href="/members"
              className="w-fit font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View all →
            </Link>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[700px]">

              <thead className="wellness-table-header">

                <tr>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700 sm:px-6">
                    Member
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700 sm:px-6">
                    Club
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700 sm:px-6">
                    Joined
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700 sm:px-6">
                    Visits
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700 sm:px-6">
                    Amount Paid
                  </th>

                </tr>

              </thead>

              <tbody>

                {recentMembers.map((member) => (

                  <tr
                    key={member.id}
                    className="wellness-table-row transition"
                  >

                    <td className="px-5 py-5 sm:px-6">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700 sm:h-11 sm:w-11">
                          {member.name
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>

                          <p className="font-semibold text-gray-900">
                            {member.name}
                          </p>

                          <p className="text-xs text-gray-500">
                            Wellness Club Member
                          </p>

                        </div>

                      </div>

                    </td>

                    <td className="px-5 py-5 text-sm font-medium text-gray-700 sm:px-6">
                      {member.club_name}
                    </td>

                    <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-600 sm:px-6">
                      {new Date(
                        member.created_at
                      ).toLocaleDateString()}
                    </td>

                    <td className="px-5 py-5 text-sm font-medium text-gray-700 sm:px-6">
                      {member.visit_count}
                    </td>

                    <td className="whitespace-nowrap px-5 py-5 text-sm font-bold text-gray-900 sm:px-6">
                      ₹
                      {Number(
                        member.amount_paid
                      ).toLocaleString("en-IN")}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          {recentMembers.length === 0 && (

            <div className="px-6 py-16 text-center">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl">
                👥
              </div>

              <h3 className="mt-5 text-lg font-bold text-gray-900">
                No members yet
              </h3>

              <p className="mt-2 text-sm text-gray-600">
                No members have been registered yet.
              </p>

              <Link
                href="/members/new"
                className="mt-6 inline-block rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                + Add Member
              </Link>

            </div>

          )}

        </div>

        {/* ================================================= */}
        {/* WELLNESS FOOTER */}
        {/* ================================================= */}

        <div className="wellness-glass mt-6 rounded-3xl p-5 sm:mt-8 sm:p-7">

          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

            <div>

              <p className="text-lg font-bold text-gray-900 sm:text-xl">
                Wellness starts with consistency. 🌿
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Keep track of every member&apos;s journey
                and progress.
              </p>

            </div>

            <Link
              href="/members/profile"
              className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:w-auto"
            >
              View Member Profiles
            </Link>

          </div>

        </div>

      </div>
    </main>
  );
}