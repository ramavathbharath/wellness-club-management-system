import { sql } from "@/app/lib/db";
import { createCheckInRequest } from "@/app/lib/actions";

type CheckInPageProps = {
  searchParams: Promise<{
    club?: string;
  }>;
};

export default async function CheckInPage({
  searchParams,
}: CheckInPageProps) {
  const params = await searchParams;

  // Get club code from the QR URL
  const clubCode = params.club?.trim();

  /*
   * No club code means the QR URL is invalid.
   */
  if (!clubCode) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-3xl">
            !
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            Invalid Check-in QR
          </h1>

          <p className="mt-3 text-gray-500">
            Please scan the official Wellness Club check-in QR code.
          </p>
        </div>
      </main>
    );
  }

  /*
   * Find the club using the club code contained
   * in the QR URL.
   */
  const clubs = await sql`
    SELECT
      id,
      name,
      club_code,
      status
    FROM clubs
    WHERE club_code = ${clubCode}
    LIMIT 1
  `;

  const club = clubs[0];

  /*
   * Club code does not exist.
   */
  if (!club) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-3xl">
            !
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            Club Not Found
          </h1>

          <p className="mt-3 text-gray-500">
            This check-in QR is not connected to a valid club.
          </p>

          <p className="mt-4 break-all rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-400">
            Club code: {clubCode}
          </p>
        </div>
      </main>
    );
  }

  /*
   * Only active clubs should allow check-in.
   */
  if (club.status !== "ACTIVE") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-yellow-100 text-3xl">
            !
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            Club Check-in Unavailable
          </h1>

          <p className="mt-3 text-gray-500">
            Check-in is currently unavailable for this club.
          </p>
        </div>
      </main>
    );
  }

  /*
   * Get only active members belonging to this club.
   */
  const members = await sql`
    SELECT
      id,
      name,
      member_code,
      profile_image
    FROM members
    WHERE club_id = ${club.id}
      AND active = TRUE
    ORDER BY name ASC
  `;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">

        {/* Club heading */}
        <div className="text-center">
          <p className="text-sm font-medium text-emerald-600">
            Wellness Club
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {club.name}
          </h1>

          <p className="mt-2 text-gray-500">
            Select your profile to check in
          </p>

          <p className="mt-1 text-sm font-semibold text-emerald-600">
            {club.club_code}
          </p>
        </div>

        {/* No active members */}
        {members.length === 0 ? (
          <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-gray-500">
              No active members are currently registered in this club.
            </p>
          </div>
        ) : (
          /* Member cards */
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <div
                key={member.id}
                className="overflow-hidden rounded-3xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                {/* Profile image */}
                <div className="flex justify-center pt-6">
                  {member.profile_image ? (
                    <img
                      src={member.profile_image}
                      alt={member.name}
                      className="h-32 w-32 rounded-full object-cover ring-4 ring-emerald-50"
                    />
                  ) : (
                    <div className="flex h-32 w-32 items-center justify-center rounded-full bg-emerald-100 text-4xl font-bold text-emerald-700 ring-4 ring-emerald-50">
                      {member.name
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Member information */}
                <div className="p-6 text-center">
                  <h2 className="text-xl font-bold text-gray-900">
                    {member.name}
                  </h2>

                  <p className="mt-1 text-sm font-semibold text-emerald-600">
                    {member.member_code}
                  </p>

                  {/* Check-in request */}
                  <form action={createCheckInRequest}>
                    <input
                      type="hidden"
                      name="member_id"
                      value={member.id}
                    />

                    <input
                      type="hidden"
                      name="club_code"
                      value={club.club_code}
                    />

                    <button
                      type="submit"
                      className="mt-5 w-full rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Check-in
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