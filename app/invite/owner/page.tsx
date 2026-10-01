"use client";

import {
  FormEvent,
  Suspense,
  useEffect,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";

function OwnerInvitationContent() {
  const searchParams = useSearchParams();

  const token = searchParams.get("token");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [loading, setLoading] = useState(true);
  const [creatingAccount, setCreatingAccount] =
    useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function validateInvitation() {
      if (!token) {
        setError("Invalid invitation link.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/invite/owner/validate?token=${encodeURIComponent(
            token
          )}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.valid) {
          setError(
            result?.error ||
              "This invitation is invalid."
          );

          setLoading(false);
          return;
        }

        setName(result.name || "");
        setEmail(result.email || "");

        setLoading(false);
      } catch (error) {
        console.error(
          "INVITATION VALIDATION ERROR:",
          error
        );

        setError(
          "Unable to validate the invitation."
        );

        setLoading(false);
      }
    }

    validateInvitation();
  }, [token]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid invitation link.");
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must be at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setCreatingAccount(true);

    try {
      const response = await fetch(
        "/api/invite/owner",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            password,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setError(
          result?.error ||
            "Unable to accept invitation."
        );

        setCreatingAccount(false);
        return;
      }

      setMessage(
        "Your Club Owner account has been created. Redirecting to login..."
      );

      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);
    } catch (error) {
      console.error(
        "OWNER INVITATION ERROR:",
        error
      );

      setError(
        "Something went wrong. Please try again."
      );

      setCreatingAccount(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />

          <h1 className="mt-5 text-xl font-semibold text-gray-900">
            Checking invitation...
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Please wait while we verify your invitation.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">
            Wellness Club
          </h1>

          <p className="mt-2 text-gray-500">
            Club Owner Invitation
          </p>
        </div>

        {error && (
          <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {!error && (
          <>
            <div className="mt-8 rounded-2xl bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Invitation for
              </p>

              <p className="mt-2 font-semibold text-gray-900">
                {name}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {email}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-5"
            >
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Create Password
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  disabled={creatingAccount}
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Confirm Password
                </label>

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(
                      event.target.value
                    )
                  }
                  placeholder="Re-enter your password"
                  required
                  minLength={8}
                  disabled={creatingAccount}
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 disabled:bg-gray-100"
                />
              </div>

              <button
                type="submit"
                disabled={creatingAccount}
                className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creatingAccount
                  ? "Creating account..."
                  : "Accept Invitation"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

export default function OwnerInvitationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />

            <h1 className="mt-5 text-xl font-semibold text-gray-900">
              Loading invitation...
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Please wait...
            </p>
          </div>
        </main>
      }
    >
      <OwnerInvitationContent />
    </Suspense>
  );
}