import { requireAuth } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import ReportsCharts from "@/app/ui/reports-charts";

export default async function ReportsPage() {
    const session = await requireAuth();
  // -----------------------------
  // MEMBER STATISTICS
  // -----------------------------

  const memberStats = await sql`
    SELECT
      COUNT(*)::int AS total_members,
      COUNT(*) FILTER (WHERE active = TRUE)::int AS active_members,
      COUNT(*) FILTER (WHERE active = FALSE)::int AS inactive_members
    FROM members
  `;

  // -----------------------------
  // VISIT STATISTICS
  // -----------------------------

  const visitStats = await sql`
    SELECT
      COUNT(*)::int AS total_visits,
      COUNT(*) FILTER (
        WHERE visit_date = CURRENT_DATE
      )::int AS today_visits,
      COUNT(*) FILTER (
        WHERE visit_date >= DATE_TRUNC('month', CURRENT_DATE)
      )::int AS this_month_visits
    FROM visits
  `;

  // -----------------------------
  // PAYMENT STATISTICS
  // -----------------------------

  const paymentStats = await sql`
    SELECT
      COALESCE(SUM(amount), 0)::numeric AS total_paid,
      COALESCE(
        SUM(amount) FILTER (
          WHERE payment_date >= DATE_TRUNC('month', CURRENT_DATE)
        ),
        0
      )::numeric AS this_month_paid
    FROM payments
  `;

  const members = memberStats[0];
  const visits = visitStats[0];
  const payments = paymentStats[0];

  const visitChartData = await sql`
  SELECT
    TO_CHAR(
      CURRENT_DATE - day_offset,
      'DD Mon'
    ) AS date,
    (
      SELECT COUNT(*)::int
      FROM visits
      WHERE visit_date = CURRENT_DATE - day_offset
    ) AS visits
  FROM generate_series(6, 0, -1) AS day_offset
`;

const paymentChartData = await sql`
  SELECT
    TO_CHAR(
      CURRENT_DATE - day_offset,
      'DD Mon'
    ) AS date,
    (
      SELECT COALESCE(SUM(amount), 0)::numeric
      FROM payments
      WHERE payment_date = CURRENT_DATE - day_offset
    ) AS amount
  FROM generate_series(6, 0, -1) AS day_offset
`;

const memberStatusChartData = [
  {
    name: "Active",
    value: Number(members.active_members),
  },
  {
    name: "Inactive",
    value: Number(members.inactive_members),
  },
];

  return (
    <main className="wellness-page min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* -----------------------------
            PAGE HEADER
        ----------------------------- */}

        <div className="mb-8">
          <p className="text-sm font-semibold text-emerald-600">
            Wellness Club
          </p>

          <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900">
            Reports
          </h1>

          <p className="mt-2 text-gray-600">
            Overview of members, visits, and payments.
          </p>
        </div>

        {/* -----------------------------
            MEMBER REPORT
        ----------------------------- */}

        <section>
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Member Overview
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Current Wellness Club membership statistics.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {/* Total Members */}

            <div className="wellness-glass-strong rounded-2xl p-6">
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Members
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {members.total_members}
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl">
                  👥
                </div>

              </div>
            </div>

            {/* Active Members */}

            <div className="wellness-glass-strong rounded-2xl p-6">
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Active Members
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {members.active_members}
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                  ✓
                </div>

              </div>
            </div>

            {/* Inactive Members */}

            <div className="wellness-glass-strong rounded-2xl p-6">
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Inactive Members
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {members.inactive_members}
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-xl">
                  ○
                </div>

              </div>
            </div>

          </div>
        </section>

        {/* -----------------------------
            VISIT REPORT
        ----------------------------- */}

        <section className="mt-10">

          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Visit Overview
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Member visit activity across the Wellness Club.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {/* Total Visits */}

            <div className="wellness-glass-strong rounded-2xl p-6">
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Visits
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {visits.total_visits}
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-xl">
                  📅
                </div>

              </div>
            </div>

            {/* Today's Visits */}

            <div className="wellness-glass-strong rounded-2xl p-6">
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Today&apos;s Visits
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {visits.today_visits}
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-xl">
                  🗓️
                </div>

              </div>
            </div>

            {/* Monthly Visits */}

            <div className="wellness-glass-strong rounded-2xl p-6">
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    This Month
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {visits.this_month_visits}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Visits this month
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-xl">
                  📈
                </div>

              </div>
            </div>

          </div>
        </section>

        {/* -----------------------------
            PAYMENT REPORT
        ----------------------------- */}

        <section className="mt-10">

          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Payment Overview
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Payment activity recorded for the Wellness Club.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            {/* Total Paid */}

            <div className="wellness-glass-strong rounded-2xl p-6">

              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Paid
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    ₹{Number(payments.total_paid).toFixed(2)}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    All recorded payments
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                  💳
                </div>

              </div>

            </div>

            {/* Monthly Payment */}

            <div className="wellness-glass-strong rounded-2xl p-6">

              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    This Month
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    ₹{Number(payments.this_month_paid).toFixed(2)}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Payments recorded this month
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl">
                  📊
                </div>

              </div>

            </div>

          </div>
        </section>

        {/* -----------------------------
            REPORT SUMMARY
        ----------------------------- */}

        <section className="wellness-glass-strong mt-10 rounded-2xl p-8">

          <h2 className="text-xl font-bold text-gray-900">
            Report Summary
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Quick summary of the Wellness Club.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">

            <div className="rounded-xl bg-emerald-50 p-5">
              <p className="text-sm font-medium text-emerald-700">
                Member Activity
              </p>

              <p className="mt-2 text-sm text-gray-700">
                {members.active_members} active members
                out of {members.total_members} total members.
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">
                Visit Activity
              </p>

              <p className="mt-2 text-sm text-gray-700">
                {visits.this_month_visits} visits have been
                recorded this month.
              </p>
            </div>

            <div className="rounded-xl bg-purple-50 p-5">
              <p className="text-sm font-medium text-purple-700">
                Payment Activity
              </p>

              <p className="mt-2 text-sm text-gray-700">
                ₹{Number(payments.this_month_paid).toFixed(2)}
                {" "}has been recorded this month.
              </p>
            </div>

          </div>

        </section>

        <ReportsCharts
           visitData={visitChartData.map((item) => ({
           date: item.date,
           visits: Number(item.visits),
           }))}
          paymentData={paymentChartData.map((item) => ({
           date: item.date,
           amount: Number(item.amount),
         }))}
         memberStatusData={memberStatusChartData}
        />

        {/* -----------------------------
            FOOTER
        ----------------------------- */}

        <div className="py-8 text-center">
          <p className="text-xs text-gray-400">
            Wellness Club Management System
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Reports and management analytics
          </p>
        </div>

      </div>
    </main>
  );
}