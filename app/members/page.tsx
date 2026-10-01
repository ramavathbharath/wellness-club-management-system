  import { sql } from "@/app/lib/db";
  import Link from "next/link";
  import { requireAuth } from "@/app/lib/require-auth";
  import { deleteMember } from "@/app/lib/actions";

  export default async function MembersPage() {
    const session = await requireAuth();

    const role = session.role;

    const isClubOwner = role === "CLUB_OWNER";
    const isMember = role === "MEMBER";

    /*
    * =====================================================
    * MEMBERS
    *
    * CLUB_OWNER -> Members belonging to their own club
    * MEMBER     -> Member profiles
    *
    * HEAD has been completely removed from the application
    * concept.
    * =====================================================
    */

    const members = isClubOwner
      ? await sql`
          SELECT
            members.id,
            members.name,
            members.phone,
            members.age,
            members.gender,
            members.created_at,
            members.active,
            members.club_id,
            clubs.name AS club_name,
            clubs.club_code
          FROM members
          INNER JOIN clubs
            ON clubs.id = members.club_id
          WHERE clubs.owner_id = ${session.id}
          ORDER BY members.created_at DESC
        `
      : await sql`
          SELECT
            members.id,
            members.name,
            members.phone,
            members.age,
            members.gender,
            members.created_at,
            members.active,
            members.club_id,
            clubs.name AS club_name,
            clubs.club_code
          FROM members
          INNER JOIN clubs
            ON clubs.id = members.club_id
          ORDER BY members.created_at DESC
        `;

    /*
    * =====================================================
    * CLUB OWNER'S CLUBS
    *
    * A club owner can modify only members belonging to
    * their own club.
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

    return (
      <main className="wellness-page min-h-screen p-4 sm:p-6 md:p-8">
        <div className="mx-auto max-w-7xl">

          {/* ================================================= */}
          {/* HEADER                                            */}
          {/* ================================================= */}

          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <p className="text-sm font-medium text-emerald-600">
                Wellness Club
              </p>

              <h1 className="mt-1 text-3xl font-bold text-gray-900">
                Members
              </h1>

              <p className="mt-2 text-gray-600">
                {isClubOwner
                  ? "View and manage members belonging to your club."
                  : "View Wellness Club member profiles."}
              </p>
            </div>

            {/* ================================================= */}
            {/* OWNER ACTIONS                                     */}
            {/* ================================================= */}

            {isClubOwner && (
              <div className="flex flex-wrap gap-3">

                <Link
                  href="/members/edit"
                  className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-medium text-gray-700 shadow-sm hover:bg-gray-50"
                >
                  Edit Member
                </Link>

                <Link
                  href="/members/new"
                  className="rounded-xl bg-emerald-600 px-5 py-3 font-medium text-white shadow-sm hover:bg-emerald-700"
                >
                  + Add Member
                </Link>

              </div>
            )}

          </div>

          {/* ================================================= */}
          {/* ACCESS INFORMATION                                 */}
          {/* ================================================= */}

          <div className="mb-6">

            {isClubOwner && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
                <span className="font-semibold">
                  CLUB OWNER:
                </span>{" "}
                You can view, add, edit and delete members
                belonging to your club.
              </div>
            )}

            {isMember && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-700">
                <span className="font-semibold">
                  MEMBER — View Only:
                </span>{" "}
                You can view member profiles, but you cannot
                modify member records.
              </div>
            )}

          </div>

          {/* ================================================= */}
          {/* MEMBERS TABLE                                     */}
          {/* ================================================= */}

          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px]">

                <thead className="bg-gray-50">

                  <tr>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Member
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Club
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Phone
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Age
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Gender
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Status
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Joined
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Actions
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {members.map((member) => {

                    /*
                    * Only a CLUB_OWNER can modify members.
                    *
                    * The member must belong to the owner's club.
                    */

                    const canModify =
                      isClubOwner &&
                      ownedClubIds.has(member.club_id);

                    return (
                      <tr
                        key={member.id}
                        className="border-t border-gray-100 hover:bg-gray-50"
                      >

                        {/* ===================================== */}
                        {/* MEMBER                                 */}
                        {/* ===================================== */}

                        <td className="px-6 py-5">

                          <div className="flex items-center gap-3">

                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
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

                        {/* ===================================== */}
                        {/* CLUB                                   */}
                        {/* ===================================== */}

                        <td className="px-6 py-5">

                          <p className="font-medium text-gray-900">
                            {member.club_name}
                          </p>

                          {member.club_code && (
                            <p className="text-xs text-gray-500">
                              {member.club_code}
                            </p>
                          )}

                        </td>

                        {/* ===================================== */}
                        {/* PHONE                                  */}
                        {/* ===================================== */}

                        <td className="px-6 py-5 text-gray-600">
                          {member.phone || "-"}
                        </td>

                        {/* ===================================== */}
                        {/* AGE                                    */}
                        {/* ===================================== */}

                        <td className="px-6 py-5 text-gray-600">
                          {member.age || "-"}
                        </td>

                        {/* ===================================== */}
                        {/* GENDER                                 */}
                        {/* ===================================== */}

                        <td className="px-6 py-5 text-gray-600">
                          {member.gender || "-"}
                        </td>

                        {/* ===================================== */}
                        {/* STATUS                                 */}
                        {/* ===================================== */}

                        <td className="px-6 py-5">

                          {member.active ? (
                            <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                              Inactive
                            </span>
                          )}

                        </td>

                        {/* ===================================== */}
                        {/* JOINED                                 */}
                        {/* ===================================== */}

                        <td className="px-6 py-5 text-gray-600">

                          {new Date(
                            member.created_at
                          ).toLocaleDateString()}

                        </td>

                        {/* ===================================== */}
                        {/* ACTIONS                                */}
                        {/* ===================================== */}

                        <td className="px-6 py-5">

                          <div className="flex flex-wrap items-center gap-2">

                            {/* Everyone can view profile */}

                            <Link
                              href={`/members/profile?member=${member.id}`}
                              className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
                            >
                              Profile
                            </Link>

                            {/* Only owner of this member's club */}

                            {canModify && (
                              <>
                                <Link
                                  href={`/members/edit?member=${member.id}`}
                                  className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                                >
                                  Edit
                                </Link>

                                <form
                                  action={deleteMember.bind(
                                    null,
                                    member.id
                                  )}
                                >
                                  <button
                                    type="submit"
                                    className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                                  >
                                    Delete
                                  </button>
                                </form>
                              </>
                            )}

                          </div>

                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>

            {/* ================================================= */}
            {/* EMPTY STATE                                       */}
            {/* ================================================= */}

            {members.length === 0 && (
              <div className="p-12 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl">
                  👥
                </div>

                <h2 className="mt-4 text-lg font-semibold text-gray-900">
                  No members yet
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  No Wellness Club members have been registered.
                </p>

                {isClubOwner && (
                  <Link
                    href="/members/new"
                    className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-3 font-medium text-white hover:bg-emerald-700"
                  >
                    + Add Member
                  </Link>
                )}

              </div>
            )}

          </div>

          {/* ================================================= */}
          {/* QUICK ACTIONS                                     */}
          {/* ================================================= */}

          {isClubOwner && (
            <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">

              <h2 className="text-xl font-bold text-gray-900">
                Quick Actions
              </h2>

              <div className="mt-5 grid gap-4 md:grid-cols-3">

                {/* Add Member */}

                <Link
                  href="/members/new"
                  className="rounded-xl border border-gray-200 p-5 transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <p className="text-lg font-semibold text-gray-900">
                    + Add Member
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Register a new Wellness Club member.
                  </p>
                </Link>

                {/* Record Visit */}

                <Link
                  href="/visits"
                  className="rounded-xl border border-gray-200 p-5 transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <p className="text-lg font-semibold text-gray-900">
                    📅 Record Visit
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Record a member&apos;s daily visit and
                    health details.
                  </p>
                </Link>

                {/* Record Payment */}

                <Link
                  href="/payments"
                  className="rounded-xl border border-gray-200 p-5 transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <p className="text-lg font-semibold text-gray-900">
                    💳 Record Payment
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Record a member payment.
                  </p>
                </Link>

              </div>

            </div>
          )}

        </div>
      </main>
    );
  }