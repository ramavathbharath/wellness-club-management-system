import { requireRole } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import { addMember } from "@/app/lib/actions";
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

export default async function NewMemberPage() {
  const session = await requireRole(["CLUB_OWNER"]);

  /*
   * Get the club owned by the logged-in club owner.
   */
  const ownedClubs = await sql<Club[]>`
    SELECT
      id,
      name,
      club_code
    FROM clubs
    WHERE owner_id = ${session.id}
    ORDER BY created_at ASC
    LIMIT 1
  `;

  const ownedClub = ownedClubs[0];

  if (!ownedClub) {
    throw new Error(
      "No club is assigned to this club owner."
    );
  }

  /*
   * Get ALL clubs.
   *
   * A sponsor can belong to any club.
   */
  const allClubs = await sql<Club[]>`
    SELECT
      id,
      name,
      club_code
    FROM clubs
    ORDER BY name ASC
  `;

  /*
   * Get all active members from all clubs.
   *
   * SponsorSelector allows the user to first
   * choose a club and then choose a sponsor
   * from that club.
   */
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
    ORDER BY c.name ASC, m.name ASC
  `;

  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Add New Member
        </h1>

        <p className="mt-2 text-gray-600">
          Add a new member to {ownedClub.name}.
        </p>

        <form
          action={addMember}
          className="mt-8 space-y-6 rounded-xl bg-white p-8 shadow"
        >
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Member Name
            </label>

            <input
              type="text"
              name="name"
              required
              placeholder="Enter member name"
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Phone Number
            </label>

            <input
              type="tel"
              name="phone"
              placeholder="Enter phone number"
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {/* Age */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Age
            </label>

            <input
              type="number"
              name="age"
              min="1"
              max="120"
              placeholder="Enter age"
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Gender
            </label>

            <select
              name="gender"
              defaultValue=""
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
            >
              <option value="">
                Select Gender
              </option>

              <option value="Male">
                Male
              </option>

              <option value="Female">
                Female
              </option>

              <option value="Other">
                Other
              </option>
            </select>
          </div>

          {/* Sponsor */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Reference / Sponsor
            </label>

            <p className="mt-1 text-sm text-gray-500">
              The sponsor can belong to any Wellness Club.
              Select the sponsor&apos;s club first, then
              select the sponsor.
            </p>

            <div className="mt-3">
              <SponsorSelector
                sponsors={sponsors}
                clubs={allClubs}
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
          >
            Add Member
          </button>
        </form>
      </div>
    </main>
  );
}