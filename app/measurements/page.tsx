import { requireAuth } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import { addMeasurement } from "@/app/lib/actions";

export default async function MeasurementsPage() {
  const session = await requireAuth();

  const members = await sql`
    SELECT
      id,
      name,
      member_code
    FROM members
    WHERE active = TRUE
    ORDER BY name ASC
  `;

  const measurements = await sql`
    SELECT
      measurements.id,
      measurements.measurement_date,
      measurements.weight,
      measurements.height,
      measurements.notes,
      members.name AS member_name,
      members.member_code
    FROM measurements
    JOIN members
      ON measurements.member_id = members.id
    ORDER BY measurements.measurement_date DESC
  `;

  return (
    <main className="wellness-page min-h-screen p-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
            Wellness Club
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Measurements & Progress
          </h1>

          <p className="mt-2 text-gray-600">
            Record member measurements and track changes over time.
          </p>
        </div>

        {/* MEASUREMENT FORM */}
        <div className="wellness-glass-strong rounded-2xl p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              Record New Measurement
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Add the member&apos;s latest measurements.
            </p>
          </div>

          <form action={addMeasurement} className="space-y-6">

            {/* MEMBER + DATE */}
            <div className="grid gap-6 md:grid-cols-2">

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Select Member
                </label>

                <select
                  name="member_id"
                  required
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">
                    Select a member
                  </option>

                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}{" "}
                      {member.member_code
                        ? `(${member.member_code})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Measurement Date
                </label>

                <input
                  type="date"
                  name="measurement_date"
                  defaultValue={
                    new Date().toISOString().split("T")[0]
                  }
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

            </div>

            {/* BODY MEASUREMENTS */}
            <div>
              <h3 className="mb-4 text-lg font-semibold text-gray-900">
                Body Measurements
              </h3>

              <div className="grid gap-6 md:grid-cols-2">

                {/* WEIGHT */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Weight (kg)
                  </label>

                  <input
                    type="number"
                    name="weight"
                    step="0.01"
                    min="0"
                    placeholder="Example: 72.50"
                    className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                {/* HEIGHT */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Height (cm)
                  </label>

                  <input
                    type="number"
                    name="height"
                    step="0.01"
                    min="0"
                    placeholder="Example: 175"
                    className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

              </div>
            </div>

            {/* NOTES */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Notes
              </label>

              <textarea
                name="notes"
                rows={4}
                placeholder="Add any additional measurement notes..."
                className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* SUBMIT */}
            <div className="flex justify-end border-t border-gray-100 pt-6">
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Save Measurement
              </button>
            </div>

          </form>
        </div>

        {/* MEASUREMENT HISTORY */}
        <div className="wellness-glass-strong mt-8 overflow-hidden rounded-2xl">

          <div className="p-8 pb-5">
            <h2 className="text-xl font-bold text-gray-900">
              Measurement History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Track how member measurements change over time.
            </p>
          </div>

          {measurements.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">

                <thead className="wellness-table-header">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Member
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Weight
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Height
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Notes
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {measurements.map((measurement) => (
                    <tr
                      key={measurement.id}
                      className="wellness-table-row"
                    >
                      <td className="px-6 py-5">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {measurement.member_name}
                          </p>

                          <p className="text-xs text-gray-500">
                            {measurement.member_code || "-"}
                          </p>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-gray-700">
                        {new Date(
                          measurement.measurement_date
                        ).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-5 font-semibold text-emerald-700">
                        {measurement.weight
                          ? `${measurement.weight} kg`
                          : "-"}
                      </td>

                      <td className="px-6 py-5 text-gray-700">
                        {measurement.height
                          ? `${measurement.height} cm`
                          : "-"}
                      </td>

                      <td className="max-w-xs px-6 py-5 text-sm text-gray-600">
                        {measurement.notes || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          ) : (
            <div className="p-8 pt-3">
              <div className="rounded-xl bg-gray-50 p-8 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl">
                  📏
                </div>

                <h3 className="mt-4 font-semibold text-gray-900">
                  No measurements yet
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  The first measurement record will appear here.
                </p>

              </div>
            </div>
          )}

        </div>

        {/* FOOTER */}
        <div className="py-8 text-center">
          <p className="text-sm text-gray-500">
            Wellness Club Management System
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Member wellness and progress management
          </p>
        </div>

      </div>
    </main>
  );
}