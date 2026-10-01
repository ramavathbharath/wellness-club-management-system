import { requireRole } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import {
  approveClubRegistration,
  rejectClubRegistration,
} from "@/app/lib/head-actions";

export default async function HeadClubRequestsPage() {
  const session = await requireRole(["HEAD"]);

  const requests = await sql`
    SELECT
      r.id,
      r.proposed_club_name,
      r.address,
      r.city,
      r.state,
      r.contact_number,
      r.description,
      r.status,
      r.rejection_reason,
      r.created_at,

      u.email AS owner_email,

      sm.name AS sponsor_name,
      sm.member_code AS sponsor_member_code,
      sm.profile_image AS sponsor_profile_image,

      sc.name AS sponsor_club_name,
      sc.club_code AS sponsor_club_code

    FROM club_registration_requests r

    INNER JOIN users u
      ON u.id = r.requested_by

    LEFT JOIN members sm
      ON sm.id = r.sponsor_member_id

    LEFT JOIN clubs sc
      ON sc.id = sm.club_id

    WHERE r.status = 'PENDING'

    ORDER BY r.created_at ASC
  `;

  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            HEAD
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Club Registration Requests
          </h1>

          <p className="mt-2 text-gray-600">
            Review and approve or reject new club
            registration requests.
          </p>
        </div>

        {requests.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-gray-900">
              No pending requests
            </p>

            <p className="mt-2 text-sm text-gray-500">
              New club registration requests will appear
              here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((request) => (
              <div
                key={request.id}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row">
                  <div>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                      PENDING
                    </span>

                    <h2 className="mt-3 text-2xl font-bold text-gray-900">
                      {request.proposed_club_name}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      Requested by:{" "}
                      {request.owner_email}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Submitted:{" "}
                      {new Date(
                        request.created_at
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 md:grid-cols-2">

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Club Information
                    </h3>

                    <div className="mt-3 space-y-2 text-sm text-gray-600">
                      <p>
                        <strong>Address:</strong>{" "}
                        {request.address ||
                          "Not provided"}
                      </p>

                      <p>
                        <strong>City:</strong>{" "}
                        {request.city ||
                          "Not provided"}
                      </p>

                      <p>
                        <strong>State:</strong>{" "}
                        {request.state ||
                          "Not provided"}
                      </p>

                      <p>
                        <strong>Contact:</strong>{" "}
                        {request.contact_number ||
                          "Not provided"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Sponsor / Reference
                    </h3>

                    {request.sponsor_name ? (
                      <div className="mt-3 flex items-center gap-3">
                        {request.sponsor_profile_image ? (
                          <img
                            src={
                              request.sponsor_profile_image
                            }
                            alt={
                              request.sponsor_name
                            }
                            className="h-12 w-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-700">
                            {request.sponsor_name
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                        )}

                        <div>
                          <p className="font-semibold text-gray-900">
                            {request.sponsor_name}
                          </p>

                          <p className="text-sm text-gray-500">
                            {request.sponsor_member_code ||
                              "No member code"}
                          </p>

                          <p className="text-xs text-gray-500">
                            {request.sponsor_club_name ||
                              "Unknown club"}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">
                        No sponsor selected.
                      </p>
                    )}
                  </div>

                </div>

                {request.description && (
                  <div className="mt-6 rounded-xl bg-gray-50 p-4">
                    <h3 className="font-semibold text-gray-900">
                      Description
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      {request.description}
                    </p>
                  </div>
                )}

                <div className="mt-6 grid gap-3 md:grid-cols-2">

                  <form
                    action={async () => {
                      "use server";

                      await approveClubRegistration(
                        request.id
                      );
                    }}
                  >
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve Club
                    </button>
                  </form>

                  <form
                    action={async (formData) => {
                      "use server";

                      const reason =
                        formData
                          .get("rejection_reason")
                          ?.toString() || "";

                      await rejectClubRegistration(
                        request.id,
                        reason
                      );
                    }}
                  >
                    <input
                      type="text"
                      name="rejection_reason"
                      required
                      placeholder="Reason for rejection"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-red-500"
                    />

                    <button
                      type="submit"
                      className="mt-2 w-full rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
                    >
                      Reject Club
                    </button>
                  </form>

                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}