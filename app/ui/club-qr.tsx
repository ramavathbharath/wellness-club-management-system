"use client";

import { QRCodeCanvas } from "qrcode.react";

type ClubQRProps = {
  clubCode: string;
  clubName: string;
};

export default function ClubQR({
  clubCode,
  clubName,
}: ClubQRProps) {
  /*
   * Always use the current browser origin.
   *
   * Example:
   * http://192.168.31.152:3000
   *
   * This prevents the QR from accidentally using:
   * http://localhost:3000
   */
  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "";

  const cleanClubCode = clubCode.trim();

  const checkInUrl = `${baseUrl}/check-in?club=${encodeURIComponent(
    cleanClubCode
  )}`;

  return (
    <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-medium text-emerald-600">
        Wellness Club
      </p>

      <h2 className="mt-2 text-2xl font-bold text-gray-900">
        {clubName}
      </h2>

      <div className="mt-6 flex justify-center">
        <QRCodeCanvas
          value={checkInUrl}
          size={240}
          level="H"
          includeMargin
        />
      </div>

      <p className="mt-5 text-lg font-bold text-gray-900">
        Club Check-in
      </p>

      <p className="mt-1 text-sm font-semibold text-emerald-600">
        {clubCode}
      </p>

      <p className="mx-auto mt-3 max-w-sm text-sm text-gray-500">
        Scan this QR code to select your profile and request
        today&apos;s club check-in.
      </p>

      {/* Helpful while testing */}
      <p className="mx-auto mt-4 max-w-md break-all rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-400">
        {checkInUrl}
      </p>
    </div>
  );
}