import { NextResponse } from "next/server";
import { sql } from "@/app/lib/db";
import { verifyPassword } from "@/app/lib/auth";
import { createSession } from "@/app/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email = body?.email?.toString().trim();
    const password = body?.password?.toString();

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required.",
        },
        { status: 400 }
      );
    }

    const users = await sql`
      SELECT
        id,
        name,
        email,
        role,
        password_hash
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    const user = users[0];

    if (!user || !user.password_hash) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(
      password,
      user.password_hash
    );

    if (!validPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    await createSession({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    let redirectTo = "/";

   
     if (user.role === "CLUB_OWNER") {
      redirectTo = "/";
    } else if (user.role === "MEMBER") {
      redirectTo = "/members/profile";
    }

    return NextResponse.json({
      success: true,
      redirectTo,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("LOGIN API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while signing in.",
      },
      { status: 500 }
    );
  }
}