"use client";

import { QRCodeCanvas } from "qrcode.react";

type MemberQRProps = {
  memberCode: string;
  memberName: string;
};

export default function MemberQR({
  memberCode,
  memberName,
}: MemberQRProps) {
  const checkInUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/check-in?member=${encodeURIComponent(
          memberCode
        )}`
      : memberCode;

  return (
    <div className="flex flex-col items-center rounded-2xl bg-white p-6 shadow-sm">
      <QRCodeCanvas
        value={checkInUrl}
        size={220}
        level="H"
        includeMargin
      />

      <p className="mt-4 text-lg font-bold text-gray-900">
        {memberName}
      </p>

      <p className="mt-1 text-sm font-semibold text-emerald-600">
        {memberCode}
      </p>

      <p className="mt-3 text-center text-xs text-gray-500">
        Scan this QR code for club check-in
      </p>
    </div>
  );
}