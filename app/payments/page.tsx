import { requireRole } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import {
  addNutritionPlan,
  updateNutritionPlan,
  deleteNutritionPlan,
  addPayment,
  updatePayment,
  deletePayment,
} from "@/app/lib/actions";

export default async function PaymentsPage() {
  const session = await requireRole(["CLUB_OWNER"]);

  // ============================================================
  // Members
  // Only members belonging to clubs owned by this club owner
  // ============================================================

  const members = await sql`
    SELECT
      members.id,
      members.name,
      members.member_code
    FROM members
    INNER JOIN clubs
      ON clubs.id = members.club_id
    WHERE
      members.active = TRUE
      AND clubs.owner_id = ${session.id}
    ORDER BY members.name ASC
  `;

  // ============================================================
  // Payments
  // Only payments belonging to this club owner's members
  // ============================================================

  const payments = await sql`
    SELECT
      p.id,
      p.member_id,
      p.amount,
      p.payment_date,
      p.payment_method,
      p.notes,
      m.name AS member_name,
      m.member_code
    FROM payments p
    JOIN members m
      ON m.id = p.member_id
    JOIN clubs c
      ON c.id = m.club_id
    WHERE c.owner_id = ${session.id}
    ORDER BY
      p.payment_date DESC,
      p.id DESC
  `;

  // ============================================================
  // Nutrition Plans
  // IMPORTANT:
  // All date calculations are performed by PostgreSQL.
  // No JavaScript date calculation is used.
  //
  // Only nutrition plans belonging to this club owner's
  // members are returned.
  // ============================================================

  const nutritionPlans = await sql`
    SELECT
      np.id,
      np.member_id,
      np.nutrition_type,
      np.nutrition_set,
      np.duration_days,
      np.start_date,
      np.end_date,
      np.notes,

      m.name AS member_name,
      m.member_code,

      CASE
        WHEN CURRENT_DATE < np.start_date::date
          THEN np.duration_days

        WHEN CURRENT_DATE <= np.end_date::date
          THEN (np.end_date::date - CURRENT_DATE) + 1

        ELSE 0
      END AS days_remaining,

      CASE
        WHEN CURRENT_DATE < np.start_date::date
          THEN 'Upcoming'

        WHEN CURRENT_DATE >= np.start_date::date
          AND CURRENT_DATE <= np.end_date::date
          AND (np.end_date::date - CURRENT_DATE) + 1 <= 3
          THEN 'Ending Soon'

        WHEN CURRENT_DATE >= np.start_date::date
          AND CURRENT_DATE <= np.end_date::date
          THEN 'Active'

        ELSE 'Expired'
      END AS plan_status

    FROM nutrition_plans np

    JOIN members m
      ON m.id = np.member_id

    JOIN clubs c
      ON c.id = m.club_id

    WHERE c.owner_id = ${session.id}

    ORDER BY
      CASE
        WHEN CURRENT_DATE >= np.start_date::date
          AND CURRENT_DATE <= np.end_date::date
          THEN 0

        WHEN CURRENT_DATE < np.start_date::date
          THEN 1

        ELSE 2
      END,

      np.start_date DESC,
      np.id DESC
  `;

  // ============================================================
  // Summary
  // ============================================================

  const totalPayments = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.amount || 0),
    0
  );

  const totalPaymentRecords = payments.length;

  const activeNutritionPlans = nutritionPlans.filter(
    (plan) =>
      String(plan.plan_status) === "Active" ||
      String(plan.plan_status) === "Ending Soon"
  ).length;

  return (
    <main className="wellness-page min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* ======================================================
            PAGE HEADER
        ======================================================= */}

        <div className="mb-8">
          <p className="text-sm font-medium text-emerald-600">
            Wellness Club
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Payments & Nutrition
          </h1>

          <p className="mt-2 text-gray-600">
            Manage member payments and nutrition plans.
          </p>
        </div>

        {/* ======================================================
            SUMMARY CARDS
        ======================================================= */}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Total Revenue
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              ₹{totalPayments.toFixed(2)}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Recorded payments
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Payment Records
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {totalPaymentRecords}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Total transactions
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Nutrition Plans
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {nutritionPlans.length}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Recorded plans
            </p>
          </div>

          <div className="wellness-glass rounded-2xl p-6">
            <p className="text-sm font-medium text-gray-500">
              Active Nutrition
            </p>

            <p className="mt-2 text-3xl font-bold text-emerald-600">
              {activeNutritionPlans}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Active or ending soon
            </p>
          </div>

        </div>

        {/* ======================================================
            ADD NUTRITION PLAN
        ======================================================= */}

        <section className="wellness-glass mt-8 rounded-3xl p-6 sm:p-8">

          <div>
            <p className="text-sm font-medium text-emerald-600">
              Nutrition
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Add Nutrition Plan
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Record either club nutrition or nutrition brought
              by the member.
            </p>
          </div>

          <form
            action={addNutritionPlan}
            className="mt-6 grid gap-5 md:grid-cols-2"
          >

            {/* Member */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Member
              </label>

              <select
                name="member_id"
                required
                defaultValue=""
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              >
                <option value="" disabled>
                  Select member
                </option>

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
            </div>

            {/* Nutrition Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Nutrition Type
              </label>

              <select
                name="nutrition_type"
                required
                defaultValue=""
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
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

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Notes
              </label>

              <input
                type="text"
                name="notes"
                placeholder="Optional notes"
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

        </section>

        {/* ======================================================
            NUTRITION PLAN HISTORY
        ======================================================= */}

        <section className="wellness-glass mt-8 overflow-hidden rounded-3xl">

          <div className="border-b border-gray-200 p-6 sm:p-8">

            <p className="text-sm font-medium text-emerald-600">
              Nutrition History
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Nutrition Plan History
            </h2>

            <p className="mt-2 text-gray-600">
              View, edit, and delete nutrition plans.
            </p>

          </div>

          {nutritionPlans.length > 0 ? (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[1200px]">

                <thead>
                  <tr className="wellness-table-header">

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Member
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Type
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Nutrition Set
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Start Date
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      End Date
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Duration
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Days Left
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Notes
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Actions
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {nutritionPlans.map((plan) => {

                    const daysLeft =
                      Number(plan.days_remaining);

                    const status =
                      String(plan.plan_status);

                    return (
                      <tr
                        key={plan.id}
                        className="wellness-table-row"
                      >

                        {/* Member */}
                        <td className="px-5 py-5">

                          <p className="font-semibold text-gray-900">
                            {plan.member_name}
                          </p>

                          {plan.member_code && (
                            <p className="mt-1 text-xs text-gray-500">
                              {plan.member_code}
                            </p>
                          )}

                        </td>

                        {/* Type */}
                        <td className="px-5 py-5">

                          <span
                            className={`rounded-full px-3 py-1 text-sm font-semibold ${
                              String(
                                plan.nutrition_type
                              ) === "CLUB"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-purple-100 text-purple-700"
                            }`}
                          >
                            {String(
                              plan.nutrition_type
                            ) === "CLUB"
                              ? "Club Nutrition"
                              : "Own Nutrition"}
                          </span>

                        </td>

                        {/* Nutrition Set */}
                        <td className="px-5 py-5 text-sm font-medium text-gray-900">
                          {plan.nutrition_set || "-"}
                        </td>

                        {/* Start Date */}
                        <td className="px-5 py-5 text-sm text-gray-700">
                          {String(
                            plan.start_date
                          ).slice(0, 10)}
                        </td>

                        {/* End Date */}
                        <td className="px-5 py-5 text-sm text-gray-700">
                          {String(
                            plan.end_date
                          ).slice(0, 10)}
                        </td>

                        {/* Duration */}
                        <td className="px-5 py-5 text-sm text-gray-700">
                          {plan.duration_days} days
                        </td>

                        {/* Days Left */}
                        <td className="px-5 py-5">

                          {status === "Expired" ? (
                            <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700">
                              Expired
                            </span>
                          ) : status === "Upcoming" ? (
                            <div>
                              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                                {daysLeft} days
                              </span>

                              <p className="mt-2 text-xs text-blue-600">
                                Upcoming
                              </p>
                            </div>
                          ) : status === "Ending Soon" ? (
                            <div>
                              <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
                                {daysLeft} days
                              </span>

                              <p className="mt-2 text-xs font-medium text-amber-600">
                                Ending Soon
                              </p>
                            </div>
                          ) : (
                            <div>
                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">
                                {daysLeft} days
                              </span>

                              <p className="mt-2 text-xs font-medium text-emerald-600">
                                Active
                              </p>
                            </div>
                          )}

                        </td>

                        {/* Notes */}
                        <td className="max-w-[220px] px-5 py-5 text-sm text-gray-500">
                          {plan.notes || "-"}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-5">

                          <div className="flex flex-col gap-2">

                            {/* Edit */}
                            <details>
                              <summary className="cursor-pointer rounded-lg bg-blue-50 px-3 py-2 text-center text-sm font-semibold text-blue-700 hover:bg-blue-100">
                                Edit
                              </summary>

                              <form
                                action={updateNutritionPlan.bind(
                                  null,
                                  plan.id
                                )}
                                className="mt-3 w-80 space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                              >

                                <select
                                  name="member_id"
                                  defaultValue={
                                    plan.member_id
                                  }
                                  required
                                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                                >
                                  {members.map(
                                    (member) => (
                                      <option
                                        key={
                                          member.id
                                        }
                                        value={
                                          member.id
                                        }
                                      >
                                        {member.name}
                                      </option>
                                    )
                                  )}
                                </select>

                                <select
                                  name="nutrition_type"
                                  defaultValue={
                                    plan.nutrition_type
                                  }
                                  required
                                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                                >
                                  <option value="CLUB">
                                    Club Nutrition Set
                                  </option>

                                  <option value="OWN">
                                    Own Nutrition
                                  </option>
                                </select>

                                <input
                                  type="text"
                                  name="nutrition_set"
                                  defaultValue={
                                    plan.nutrition_set || ""
                                  }
                                  required
                                  placeholder="Nutrition Set"
                                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                                />

                                <input
                                  type="number"
                                  name="duration_days"
                                  min="1"
                                  defaultValue={
                                    plan.duration_days
                                  }
                                  required
                                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                                />

                                <input
                                  type="date"
                                  name="start_date"
                                  defaultValue={String(
                                    plan.start_date
                                  ).slice(0, 10)}
                                  required
                                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                                />

                                <input
                                  type="text"
                                  name="notes"
                                  defaultValue={
                                    plan.notes || ""
                                  }
                                  placeholder="Notes"
                                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                                />

                                <button
                                  type="submit"
                                  className="w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                                >
                                  Save Changes
                                </button>

                              </form>
                            </details>

                            {/* Delete */}
                            <form
                              action={deleteNutritionPlan.bind(
                                null,
                                plan.id
                              )}
                            >
                              <button
                                type="submit"
                                className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                              >
                                Delete
                              </button>
                            </form>

                          </div>

                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>
          ) : (
            <div className="p-10 text-center text-gray-500">
              No nutrition plans recorded yet.
            </div>
          )}

        </section>

        {/* ======================================================
            ADD PAYMENT
        ======================================================= */}

        <section className="wellness-glass mt-8 rounded-3xl p-6 sm:p-8">

          <div>
            <p className="text-sm font-medium text-emerald-600">
              Payments
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Add Club Nutrition Payment
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Record a payment when the member purchases
              nutrition from the club.
            </p>
          </div>

          <form
            action={addPayment}
            className="mt-6 grid gap-5 md:grid-cols-2"
          >

            {/* Member */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Member
              </label>

              <select
                name="member_id"
                required
                defaultValue=""
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              >
                <option value="" disabled>
                  Select member
                </option>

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
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Amount
              </label>

              <input
                type="number"
                name="amount"
                min="0"
                step="0.01"
                required
                placeholder="Example: 1500"
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Payment Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Payment Date
              </label>

              <input
                type="date"
                name="payment_date"
                required
                defaultValue={new Date()
                  .toISOString()
                  .slice(0, 10)}
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Method */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Payment Method
              </label>

              <select
                name="payment_method"
                required
                defaultValue=""
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              >
                <option value="" disabled>
                  Select method
                </option>

                <option value="CASH">
                  Cash
                </option>

                <option value="UPI">
                  UPI
                </option>

                <option value="BANK_TRANSFER">
                  Bank Transfer
                </option>

                <option value="CARD">
                  Card
                </option>
              </select>
            </div>

            {/* Notes */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">
                Notes
              </label>

              <textarea
                name="notes"
                rows={3}
                placeholder="Optional notes"
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Submit */}
            <div className="md:col-span-2">

              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700"
              >
                + Add Payment
              </button>

            </div>

          </form>

        </section>

        {/* ======================================================
            PAYMENT HISTORY
        ======================================================= */}

        <section className="wellness-glass mt-8 overflow-hidden rounded-3xl">

          <div className="border-b border-gray-200 p-6 sm:p-8">

            <p className="text-sm font-medium text-emerald-600">
              Transactions
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Payment History
            </h2>

          </div>

          {payments.length > 0 ? (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[1000px]">

                <thead>
                  <tr className="wellness-table-header">

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Member
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Amount
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Method
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Notes
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700">
                      Actions
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="wellness-table-row"
                    >

                      {/* Member */}
                      <td className="px-5 py-5">

                        <p className="font-semibold text-gray-900">
                          {payment.member_name}
                        </p>

                        {payment.member_code && (
                          <p className="mt-1 text-xs text-gray-500">
                            {payment.member_code}
                          </p>
                        )}

                      </td>

                      {/* Amount */}
                      <td className="px-5 py-5 text-sm font-bold text-gray-900">
                        ₹{Number(
                          payment.amount
                        ).toFixed(2)}
                      </td>

                      {/* Date */}
                      <td className="px-5 py-5 text-sm text-gray-700">
                        {String(
                          payment.payment_date
                        ).slice(0, 10)}
                      </td>

                      {/* Method */}
                      <td className="px-5 py-5">

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                          {payment.payment_method ||
                            "-"}
                        </span>

                      </td>

                      {/* Notes */}
                      <td className="max-w-[220px] px-5 py-5 text-sm text-gray-500">
                        {payment.notes || "-"}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-5">

                        <div className="flex flex-col gap-2">

                          {/* Edit Payment */}
                          <details>

                            <summary className="cursor-pointer rounded-lg bg-blue-50 px-3 py-2 text-center text-sm font-semibold text-blue-700 hover:bg-blue-100">
                              Edit
                            </summary>

                            <form
                              action={updatePayment.bind(
                                null,
                                payment.id
                              )}
                              className="mt-3 w-80 space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                            >

                              <select
                                name="member_id"
                                defaultValue={
                                  payment.member_id
                                }
                                required
                                className="w-full rounded-lg border border-gray-200 px-3 py-2"
                              >
                                {members.map(
                                  (member) => (
                                    <option
                                      key={
                                        member.id
                                      }
                                      value={
                                        member.id
                                      }
                                    >
                                      {member.name}
                                    </option>
                                  )
                                )}
                              </select>

                              <input
                                type="number"
                                name="amount"
                                min="0"
                                step="0.01"
                                defaultValue={Number(
                                  payment.amount
                                )}
                                required
                                className="w-full rounded-lg border border-gray-200 px-3 py-2"
                              />

                              <input
                                type="date"
                                name="payment_date"
                                defaultValue={String(
                                  payment.payment_date
                                ).slice(0, 10)}
                                required
                                className="w-full rounded-lg border border-gray-200 px-3 py-2"
                              />

                              <select
                                name="payment_method"
                                defaultValue={
                                  payment.payment_method ||
                                  ""
                                }
                                required
                                className="w-full rounded-lg border border-gray-200 px-3 py-2"
                              >
                                <option value="CASH">
                                  Cash
                                </option>

                                <option value="UPI">
                                  UPI
                                </option>

                                <option value="BANK_TRANSFER">
                                  Bank Transfer
                                </option>

                                <option value="CARD">
                                  Card
                                </option>
                              </select>

                              <textarea
                                name="notes"
                                rows={3}
                                defaultValue={
                                  payment.notes ||
                                  ""
                                }
                                placeholder="Notes"
                                className="w-full rounded-lg border border-gray-200 px-3 py-2"
                              />

                              <button
                                type="submit"
                                className="w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                              >
                                Save Changes
                              </button>

                            </form>

                          </details>

                          {/* Delete Payment */}
                          <form
                            action={deletePayment.bind(
                              null,
                              payment.id
                            )}
                          >
                            <button
                              type="submit"
                              className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                            >
                              Delete
                            </button>
                          </form>

                        </div>

                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>
          ) : (
            <div className="p-10 text-center text-gray-500">
              No payments recorded yet.
            </div>
          )}

        </section>

        {/* Footer */}
        <div className="py-8 text-center text-sm text-gray-500">
          Wellness Club Management System
        </div>

      </div>
    </main>
  );
}

