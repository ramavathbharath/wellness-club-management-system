"use client";

import { FormEvent, useState } from "react";
import { createClubOwnerInvitation } from "@/app/lib/owner-invitation-actions";

export default function CreateOwnerForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [invitationLink, setInvitationLink] = useState("");

  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setMessage("");
    setError("");
    setInvitationLink("");
    setCopied(false);
    setLoading(true);

    try {
      const formData = new FormData();

      formData.set("name", name);
      formData.set("email", email);

      const result =
        await createClubOwnerInvitation(formData);

      if (result?.success && result.token) {
        const link = `${window.location.origin}/invite/owner?token=${result.token}`;

        setInvitationLink(link);

        setMessage(
          "Invitation created successfully."
        );

        setName("");
        setEmail("");
      }
    } catch (error) {
      console.error(
        "CREATE OWNER INVITATION ERROR:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Unable to create invitation."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyInvitationLink() {
    if (!invitationLink) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        invitationLink
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error(
        "COPY INVITATION LINK ERROR:",
        error
      );

      setError(
        "Unable to copy the invitation link."
      );
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-gray-900">
        Invite Club Owner
      </h2>

      <p className="mt-1 text-sm text-gray-500">
        The owner will receive an invitation and create
        their own password.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5"
      >
        <div>
          <label className="text-sm font-medium text-gray-700">
            Owner Name
          </label>

          <input
            type="text"
            value={name}
            onChange={(event) =>
              setName(event.target.value)
            }
            placeholder="Enter owner's name"
            required
            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">
            Email Address
          </label>

          <input
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            placeholder="owner@example.com"
            required
            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </div>

        {message && (
          <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {invitationLink && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-sm font-semibold text-emerald-800">
              Invitation Link
            </p>

            <p className="mt-2 break-all rounded-lg bg-white p-3 text-sm text-gray-700">
              {invitationLink}
            </p>

            <button
              type="button"
              onClick={copyInvitationLink}
              className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {copied
                ? "Copied!"
                : "Copy Invitation Link"}
            </button>

            <p className="mt-3 text-xs text-emerald-700">
              Share this link with the invited Club Owner.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Creating invitation..."
            : "Send Invitation"}
        </button>
      </form>
    </section>
  );
}