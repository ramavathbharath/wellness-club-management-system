import { requireRole } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import { registerNewClub } from "@/app/lib/club-actions";
import SponsorSelector from "@/app/ui/sponsor-selector";

type Club = {
  id: string;
  name: string;
  club_code: string | null;
};

type Sponsor = {
  id: string;
  name: string;
  member_code: string | null;
  profile_image: string | null;
  club_id: string;
  club_name: string;
  club_code: string | null;
};

type RegistrationRequest = {
  id: string;
  proposed_club_name: string;
  city: string | null;
  state: string | null;
  status: string;
  created_at: string;
};

export default async function RegisterClubPage({
  searchParams,
}: {
  searchParams: Promise<{
    submitted?: string;
  }>;
}) {
  const session = await requireRole(["CLUB_OWNER"]);

  const params = await searchParams;

  const clubs = await sql<Club[]>`
    SELECT
      id,
      name,
      club_code
    FROM clubs
    ORDER BY name ASC
  `;

  const sponsors = await sql<Sponsor[]>`
    SELECT
      m.id,
      m.name,
      m.member_code,
      m.profile_image,
      m.club_id,
      c.name AS club_name,
      c.club_code
    FROM members m
    INNER JOIN clubs c
      ON c.id = m.club_id
    WHERE m.active = TRUE
      AND c.status = 'ACTIVE'
    ORDER BY c.name ASC, m.name ASC
  `;

  const pendingRequests = await sql<RegistrationRequest[]>`
    SELECT
      id,
      proposed_club_name,
      city,
      state,
      status,
      created_at
    FROM club_registration_requests
    WHERE requested_by = ${session.id}
    ORDER BY created_at DESC
  `;

  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            Club Owner
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Register New Club
          </h1>

          <p className="mt-2 max-w-2xl text-gray-600">
            Submit your new club for approval. The club will
            become active only after the required approval.
          </p>
        </div>

        {/* Success message */}
        {params.submitted === "true" && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="font-semibold text-emerald-800">
              Club registration submitted successfully.
            </p>

            <p className="mt-1 text-sm text-emerald-700">
              Your request is now pending approval.
            </p>
          </div>
        )}

        {/* Registration form */}
        <form
          action={registerNewClub}
          className="rounded-2xl bg-white p-6 shadow-sm md:p-8"
        >
          <h2 className="text-xl font-semibold text-gray-900">
            Club Information
          </h2>

          <div className="mt-6 space-y-6">

            {/* Club name */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Club Name
              </label>

              <input
                type="text"
                name="club_name"
                required
                placeholder="Enter your club name"
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Address
              </label>

              <textarea
                name="address"
                rows={3}
                placeholder="Enter club address"
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* City / State */}
            <div className="grid gap-6 md:grid-cols-2">

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  City
                </label>

                <input
                  type="text"
                  name="city"
                  placeholder="City"
                  className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  State
                </label>

                <input
                  type="text"
                  name="state"
                  placeholder="State"
                  className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-emerald-500"
                />
              </div>

            </div>

            {/* Contact */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Contact Number
              </label>

              <input
                type="tel"
                name="contact_number"
                placeholder="Club contact number"
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Description
              </label>

              <textarea
                name="description"
                rows={4}
                placeholder="Tell us about the club"
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Sponsor */}
            <div className="border-t border-gray-200 pt-6">

              <h3 className="text-lg font-semibold text-gray-900">
                Sponsor / Reference
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Select the existing member who is sponsoring
                or referring this new club.
              </p>

              <div className="mt-4">
                <SponsorSelector
                  sponsors={sponsors}
                  clubs={clubs}
                />
              </div>

            </div>

            {/* Approval information */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="font-semibold text-amber-800">
                Approval required
              </p>

              <p className="mt-1 text-sm text-amber-700">
                This registration will remain pending until
                it receives the required approval.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700"
            >
              Submit Club Registration
            </button>

          </div>
        </form>

        {/* Previous requests */}
        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm md:p-8">

          <h2 className="text-xl font-semibold text-gray-900">
            My Club Registration Requests
          </h2>

          {pendingRequests.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              You have not submitted any club registration
              requests yet.
            </p>
          ) : (
            <div className="mt-5 space-y-3">

              {pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 p-4 md:flex-row md:items-center"
                >
                  <div>
                    <p className="font-semibold text-gray-900">
                      {request.proposed_club_name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {[request.city, request.state]
                        .filter(Boolean)
                        .join(", ") ||
                        "Location not provided"}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                      request.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700"
                        : request.status === "REJECTED"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {request.status}
                  </span>
                </div>
              ))}

            </div>
          )}

        </section>

      </div>
    </main>
  );
}