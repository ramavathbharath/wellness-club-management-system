"use client";

import { useMemo, useState } from "react";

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

type SponsorSelectorProps = {
  sponsors: Sponsor[];
  clubs: Club[];
  initialSponsor?: Sponsor | null;
};

export default function SponsorSelector({
  sponsors,
  clubs,
  initialSponsor = null,
}: SponsorSelectorProps) {
  const [selectedSponsor, setSelectedSponsor] =
    useState<Sponsor | null>(initialSponsor);

  const [selectedClubId, setSelectedClubId] = useState(
    initialSponsor?.club_id ?? ""
  );

  const [open, setOpen] = useState(false);

  const filteredSponsors = useMemo(() => {
    if (!selectedClubId) {
      return [];
    }

    return sponsors.filter(
      (sponsor) => sponsor.club_id === selectedClubId
    );
  }, [sponsors, selectedClubId]);

  function handleClubChange(clubId: string) {
    setSelectedClubId(clubId);
    setSelectedSponsor(null);
    setOpen(false);
  }

  return (
    <div className="space-y-4">
      {/* Value submitted to the server */}
      <input
        type="hidden"
        name="sponsor_member_id"
        value={selectedSponsor?.id ?? ""}
      />

      {/* Sponsor Club */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Sponsor Club
        </label>

        <p className="mt-1 text-xs text-gray-500">
          Select the club where the sponsor belongs.
        </p>

        <select
          value={selectedClubId}
          onChange={(event) =>
            handleClubChange(event.target.value)
          }
          className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
        >
          <option value="">
            Select Sponsor Club
          </option>

          {clubs.map((club) => (
            <option key={club.id} value={club.id}>
              {club.name}
              {club.club_code
                ? ` — ${club.club_code}`
                : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Sponsor */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Sponsor / Reference
        </label>

        <button
          type="button"
          onClick={() => {
            if (selectedClubId) {
              setOpen(!open);
            }
          }}
          disabled={!selectedClubId}
          className="mt-2 flex w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-4 py-3 text-left outline-none hover:border-blue-400 disabled:cursor-not-allowed disabled:bg-gray-100"
        >
          {selectedSponsor ? (
            <div className="flex items-center gap-3">
              {selectedSponsor.profile_image ? (
                <img
                  src={selectedSponsor.profile_image}
                  alt={selectedSponsor.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600">
                  {selectedSponsor.name
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}

              <div>
                <p className="font-medium text-gray-900">
                  {selectedSponsor.name}
                </p>

                <p className="text-xs text-gray-500">
                  {selectedSponsor.member_code ||
                    "No member code"}
                  {" • "}
                  {selectedSponsor.club_name}
                </p>
              </div>
            </div>
          ) : (
            <span className="text-gray-500">
              {selectedClubId
                ? "Select Sponsor"
                : "Select Sponsor Club First"}
            </span>
          )}

          <span className="ml-3 text-gray-400">
            {open ? "▲" : "▼"}
          </span>
        </button>

        {/* Sponsor list */}
        {open && selectedClubId && (
          <div className="relative z-50 mt-2 max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
            {/* No sponsor */}
            <button
              type="button"
              onClick={() => {
                setSelectedSponsor(null);
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                —
              </div>

              <div>
                <p className="font-medium text-gray-900">
                  No Sponsor / Direct Member
                </p>

                <p className="text-xs text-gray-500">
                  This member has no reference.
                </p>
              </div>
            </button>

            {/* Sponsors */}
            {filteredSponsors.map((sponsor) => (
              <button
                key={sponsor.id}
                type="button"
                onClick={() => {
                  setSelectedSponsor(sponsor);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 border-t border-gray-100 px-4 py-3 text-left hover:bg-blue-50"
              >
                {sponsor.profile_image ? (
                  <img
                    src={sponsor.profile_image}
                    alt={sponsor.name}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600">
                    {sponsor.name
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}

                <div>
                  <p className="font-medium text-gray-900">
                    {sponsor.name}
                  </p>

                  <p className="text-xs text-gray-500">
                    {sponsor.member_code ||
                      "No member code"}
                    {" • "}
                    {sponsor.club_name}
                  </p>
                </div>
              </button>
            ))}

            {filteredSponsors.length === 0 && (
              <div className="px-4 py-6 text-center text-sm text-gray-500">
                No active members found in this club.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}