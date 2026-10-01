import { requireRole } from "@/app/lib/require-auth";
import { sql } from "@/app/lib/db";
import { updateMember } from "@/app/lib/actions";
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

type SelectedMember = {
  id: string;
  name: string;
  phone: string | null;
  age: number | null;
  gender: string | null;
  sponsor_member_id: string | null;
};

export default async function EditMemberPage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string }>;
}) {
  const session = await requireRole(["CLUB_OWNER"]);

  const params = await searchParams;
  const selectedId = params.member;

  /*
   * Get the club owned by the current owner.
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
    throw new Error("No club is assigned to this club owner.");
  }

  /*
   * Only members from the owner's own club
   * can appear in the edit-member selector.
   */
  const members = await sql<
    {
      id: string;
      name: string;
      member_code: string | null;
    }[]
  >`
    SELECT
      id,
      name,
      member_code
    FROM members
    WHERE club_id = ${ownedClub.id}
    ORDER BY name ASC
  `;

  /*
   * Sponsors can belong to ANY active club.
   *
   * This is intentional because the application
   * allows cross-club sponsor relationships.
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
   * Get active members from all clubs as
   * possible sponsors.
   *
   * The selected member itself is excluded.
   */
  const sponsors = selectedId
    ? await sql<Sponsor[]>`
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
          AND m.id != ${selectedId}
        ORDER BY c.name ASC, m.name ASC
      `
    : await sql<Sponsor[]>`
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

  let selectedMember: SelectedMember | null = null;

  /*
   * SECURITY CHECK
   *
   * Even if someone manually changes the URL to:
   *
   * /members/edit?member=ANOTHER_CLUB_MEMBER_ID
   *
   * the member will only be returned if they belong
   * to the current owner's club.
   */
  if (selectedId) {
    const result = await sql<SelectedMember[]>`
      SELECT
        id,
        name,
        phone,
        age,
        gender,
        sponsor_member_id
      FROM members
      WHERE id = ${selectedId}
        AND club_id = ${ownedClub.id}
      LIMIT 1
    `;

    selectedMember = result[0] ?? null;
  }

  /*
   * Get the current sponsor.
   *
   * Sponsors are allowed to belong to ANY club.
   */
  let selectedSponsor: Sponsor | null = null;

  if (selectedMember?.sponsor_member_id) {
    const sponsorResult = await sql<Sponsor[]>`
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
      WHERE m.id = ${selectedMember.sponsor_member_id}
      LIMIT 1
    `;

    selectedSponsor = sponsorResult[0] ?? null;
  }

  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Edit Member
        </h1>

        <p className="mt-2 text-gray-600">
          Select a member to edit their information and
          reference.
        </p>

        {/* Member Selection */}
        <form
          method="GET"
          className="mt-8 rounded-xl bg-white p-8 shadow"
        >
          <label className="block text-sm font-medium text-gray-700">
            Select Member
          </label>

          <select
            name="member"
            defaultValue={selectedId ?? ""}
            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="">
              Select a member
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

          <button
            type="submit"
            className="mt-4 rounded-lg bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
          >
            Select Member
          </button>
        </form>

        {/* Edit Form */}
        {selectedMember && (
          <form
            action={updateMember.bind(
              null,
              selectedMember.id
            )}
            className="mt-8 space-y-6 rounded-xl bg-white p-8 shadow"
          >
            <h2 className="text-xl font-semibold text-gray-900">
              Member Information
            </h2>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Member Name
              </label>

              <input
                type="text"
                name="name"
                defaultValue={selectedMember.name}
                required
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
                defaultValue={selectedMember.phone ?? ""}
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
                defaultValue={selectedMember.age ?? ""}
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
                defaultValue={selectedMember.gender ?? ""}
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
                A sponsor can belong to any club.
                First select the sponsor&apos;s club,
                then select the person.
              </p>

              <div className="mt-3">
                <SponsorSelector
                  sponsors={sponsors}
                  clubs={allClubs}
                  initialSponsor={selectedSponsor}
                />
              </div>
            </div>

            {/* Save */}
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
            >
              Save Changes
            </button>
          </form>
        )}
      </div>
    </main>
  );
}