"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type StatusRefreshProps = {
  requestId: string;
};

export default function StatusRefresh({
  requestId,
}: StatusRefreshProps) {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [router, requestId]);

  return (
    <p className="mt-5 text-xs text-gray-400">
      Checking for approval...
    </p>
  );
}