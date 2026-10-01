import { NextResponse } from "next/server";
import crypto from "crypto";

import { sql } from "@/app/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        {
          valid: false,
          status: "INVALID",
          error: "Invitation token is missing.",
        },
        { status: 400 }
      );
    }

    /*
     * Hash the raw token.
     * The database stores only the SHA-256 hash.
     */
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    /*
     * Find the invitation.
     */
    const invitations = await sql`
      SELECT
        id,
        name,
        email,
        expires_at,
        accepted_at
      FROM club_owner_invitations
      WHERE token_hash = ${tokenHash}
      LIMIT 1
    `;

    const invitation = invitations[0];

    /*
     * Token doesn't exist.
     */
    if (!invitation) {
      return NextResponse.json(
        {
          valid: false,
          status: "INVALID",
          error: "Invalid invitation.",
        },
        { status: 404 }
      );
    }

    /*
     * Invitation was already used.
     */
    if (invitation.accepted_at) {
      return NextResponse.json(
        {
          valid: false,
          status: "ACCEPTED",
          error:
            "This invitation has already been accepted.",
        },
        { status: 400 }
      );
    }

    /*
     * Check expiration.
     */
    const expiresAt = new Date(
      invitation.expires_at
    );

    const now = new Date();

    if (expiresAt <= now) {
      return NextResponse.json(
        {
          valid: false,
          status: "EXPIRED",
          name: invitation.name,
          email: invitation.email,
          expires_at: invitation.expires_at,
          error:
            "This invitation has expired.",
        },
        { status: 400 }
      );
    }

    /*
     * Invitation is valid.
     */
    return NextResponse.json({
      valid: true,
      status: "VALID",
      name: invitation.name,
      email: invitation.email,
      expires_at: invitation.expires_at,
    });

  } catch (error) {
    console.error(
      "VALIDATE OWNER INVITATION ERROR:",
      error
    );

    return NextResponse.json(
      {
        valid: false,
        status: "ERROR",
        error:
          "Unable to validate the invitation.",
      },
      { status: 500 }
    );
  }
}