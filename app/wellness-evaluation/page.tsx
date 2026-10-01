import { requireAuth } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import { addWellnessEvaluation } from "@/app/lib/actions";

export default async function WellnessEvaluationPage() {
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

  const evaluations = await sql`
    SELECT
      wellness_evaluations.id,
      wellness_evaluations.evaluation_date,
      wellness_evaluations.wellness_goal,
      wellness_evaluations.lifestyle_habits,
      wellness_evaluations.nutrition_habits,
      wellness_evaluations.physical_activity,
      wellness_evaluations.sleep_habits,
      wellness_evaluations.water_intake,
      wellness_evaluations.notes,
      members.name AS member_name,
      members.member_code
    FROM wellness_evaluations
    JOIN members
      ON wellness_evaluations.member_id = members.id
    ORDER BY wellness_evaluations.evaluation_date DESC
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
            Wellness Evaluation
          </h1>

          <p className="mt-2 text-gray-600">
            Record and review a member&apos;s wellness goals and lifestyle
            information.
          </p>
        </div>

        {/* EVALUATION FORM */}
        <div className="wellness-glass-strong rounded-2xl p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              New Wellness Evaluation
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Record the member&apos;s current wellness information.
            </p>
          </div>

          <form action={addWellnessEvaluation} className="space-y-6">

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
                  Evaluation Date
                </label>

                <input
                  type="date"
                  name="evaluation_date"
                  defaultValue={
                    new Date().toISOString().split("T")[0]
                  }
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

            </div>

            {/* WELLNESS GOAL */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Wellness Goal
              </label>

              <input
                type="text"
                name="wellness_goal"
                placeholder="Example: Improve daily wellness routine"
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* LIFESTYLE */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Lifestyle Habits
              </label>

              <textarea
                name="lifestyle_habits"
                rows={4}
                placeholder="Describe relevant lifestyle habits..."
                className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* NUTRITION */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Nutrition Habits
              </label>

              <textarea
                name="nutrition_habits"
                rows={4}
                placeholder="Describe general nutrition habits..."
                className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* PHYSICAL ACTIVITY */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Physical Activity
              </label>

              <textarea
                name="physical_activity"
                rows={4}
                placeholder="Describe regular physical activities..."
                className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* SLEEP */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Sleep Habits
              </label>

              <textarea
                name="sleep_habits"
                rows={4}
                placeholder="Describe general sleep habits..."
                className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* WATER */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Water Intake
              </label>

              <input
                type="text"
                name="water_intake"
                placeholder="Example: 2-3 litres per day"
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* NOTES */}
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Additional Notes
              </label>

              <textarea
                name="notes"
                rows={4}
                placeholder="Add any additional wellness notes..."
                className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* SUBMIT */}
            <div className="flex justify-end border-t border-gray-100 pt-6">
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Save Wellness Evaluation
              </button>
            </div>

          </form>
        </div>

        {/* EVALUATION HISTORY */}
        <div className="wellness-glass-strong mt-8 overflow-hidden rounded-2xl">

          <div className="p-8 pb-5">
            <h2 className="text-xl font-bold text-gray-900">
              Evaluation History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Previous wellness evaluations recorded in the system.
            </p>
          </div>

          {evaluations.length > 0 ? (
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
                      Wellness Goal
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Physical Activity
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Water Intake
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {evaluations.map((evaluation) => (
                    <tr
                      key={evaluation.id}
                      className="wellness-table-row"
                    >
                      <td className="px-6 py-5">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {evaluation.member_name}
                          </p>

                          <p className="text-xs text-gray-500">
                            {evaluation.member_code || "-"}
                          </p>
                        </div>
                      </td>

                      <td className="px-6 py-5 whitespace-nowrap text-gray-700">
                        {new Date(
                          evaluation.evaluation_date
                        ).toLocaleDateString()}
                      </td>

                      <td className="max-w-xs px-6 py-5 text-gray-700">
                        {evaluation.wellness_goal || "-"}
                      </td>

                      <td className="max-w-xs px-6 py-5 text-gray-600">
                        {evaluation.physical_activity || "-"}
                      </td>

                      <td className="px-6 py-5 text-gray-700">
                        {evaluation.water_intake || "-"}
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
                  🌿
                </div>

                <h3 className="mt-4 font-semibold text-gray-900">
                  No evaluations yet
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  The first wellness evaluation will appear here.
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
            Member wellness and lifestyle management
          </p>
        </div>

      </div>
    </main>
  );
}