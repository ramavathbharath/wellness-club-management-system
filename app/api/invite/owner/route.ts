import { NextResponse } from "next/server";
import crypto from "crypto";

import { sql } from "@/app/lib/db";
import { hashPassword } from "@/app/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const token = body?.token?.toString();
    const password = body?.password?.toString();

    if (!token) {
      return NextResponse.json(
        {
          error: "Invitation token is missing.",
        },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        {
          error: "Password is required.",
        },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 8 characters.",
        },
        { status: 400 }
      );
    }

    /*
     * Convert the invitation token into its SHA-256 hash.
     * Only the hash is stored in the database.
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

    if (!invitation) {
      return NextResponse.json(
        {
          error: "Invalid invitation.",
        },
        { status: 400 }
      );
    }

    /*
     * Prevent the same invitation from being used twice.
     */
    if (invitation.accepted_at) {
      return NextResponse.json(
        {
          error:
            "This invitation has already been accepted.",
        },
        { status: 400 }
      );
    }

    /*
     * Check invitation expiration.
     */
    if (
      new Date(invitation.expires_at) <=
      new Date()
    ) {
      return NextResponse.json(
        {
          error:
            "This invitation has expired.",
        },
        { status: 400 }
      );
    }

    /*
     * Make sure an account with this email
     * has not already been created.
     */
    const existingUsers = await sql`
      SELECT id
      FROM users
      WHERE LOWER(email) = LOWER(${invitation.email})
      LIMIT 1
    `;

    if (existingUsers.length > 0) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists.",
        },
        { status: 400 }
      );
    }

    /*
     * Hash the password before storing it.
     */
    const passwordHash =
      await hashPassword(password);

    /*
     * Create the Club Owner account.
     */
    await sql`
      INSERT INTO users (
        name,
        email,
        password_hash,
        role
      )
      VALUES (
        ${invitation.name},
        ${invitation.email},
        ${passwordHash},
        'CLUB_OWNER'
      )
    `;

    /*
     * Mark the invitation as accepted.
     */
    await sql`
      UPDATE club_owner_invitations
      SET accepted_at = CURRENT_TIMESTAMP
      WHERE id = ${invitation.id}
    `;

    return NextResponse.json({
      success: true,
      message:
        "Club Owner account created successfully.",
    });

  } catch (error) {
    console.error(
      "OWNER INVITATION ACCEPT ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Something went wrong while accepting the invitation.",
      },
      { status: 500 }
    );
  }
}