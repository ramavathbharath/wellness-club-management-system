import { requireRole } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import CreateOwnerForm from "./create-owner-form";

export default async function ClubOwnersPage() {
  await requireRole(["HEAD"]);

  const invitations = await sql`
    SELECT
      i.id,
      i.name,
      i.email,
      i.expires_at,
      i.accepted_at,
      i.created_at,
      u.name AS invited_by_name
    FROM club_owner_invitations i
    LEFT JOIN users u
      ON u.id = i.invited_by
    ORDER BY i.created_at DESC
  `;

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            HEAD
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Club Owners
          </h1>

          <p className="mt-2 text-gray-600">
            Invite new Club Owners to join the Wellness Club
            management system.
          </p>
        </div>

        {/* Invitation Form */}
        <CreateOwnerForm />

        {/* Invitation List */}
        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

          <h2 className="text-xl font-semibold text-gray-900">
            Invitations
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            View the Club Owner invitations created by HEAD.
          </p>

          {invitations.length === 0 ? (
            <div className="mt-6 rounded-xl bg-gray-50 p-8 text-center">
              <p className="text-lg font-semibold text-gray-900">
                No invitations yet
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Create a Club Owner invitation using the form
                above.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">

              <table className="w-full min-w-[700px] text-left">

                <thead>
                  <tr className="border-b border-gray-200 text-sm text-gray-500">

                    <th className="px-4 py-3">
                      Name
                    </th>

                    <th className="px-4 py-3">
                      Email
                    </th>

                    <th className="px-4 py-3">
                      Status
                    </th>

                    <th className="px-4 py-3">
                      Expires
                    </th>

                    <th className="px-4 py-3">
                      Invited By
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {invitations.map((invitation) => {

                    const expired =
                      new Date(invitation.expires_at) <
                      new Date();

                    let status = "PENDING";

                    if (invitation.accepted_at) {
                      status = "ACCEPTED";
                    } else if (expired) {
                      status = "EXPIRED";
                    }

                    return (
                      <tr
                        key={invitation.id}
                        className="border-b border-gray-100"
                      >

                        <td className="px-4 py-4">
                          <p className="font-medium text-gray-900">
                            {invitation.name}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-gray-600">
                            {invitation.email}
                          </p>
                        </td>

                        <td className="px-4 py-4">

                          {status === "PENDING" && (
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                              PENDING
                            </span>
                          )}

                          {status === "ACCEPTED" && (
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                              ACCEPTED
                            </span>
                          )}

                          {status === "EXPIRED" && (
                            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                              EXPIRED
                            </span>
                          )}

                        </td>

                        <td className="px-4 py-4 text-sm text-gray-500">
                          {new Date(
                            invitation.expires_at
                          ).toLocaleString()}
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-600">
                          {invitation.invited_by_name ||
                            "HEAD"}
                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>
          )}

        </section>

      </div>
    </main>
  );
}