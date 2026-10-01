import { NextResponse } from "next/server";
import { sql } from "@/app/lib/db";

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    const id = body.id?.toString();
    const photoDate = body.photoDate?.toString();
    const weekNumber =
      body.weekNumber !== undefined &&
      body.weekNumber !== null &&
      body.weekNumber !== ""
        ? Number(body.weekNumber)
        : null;

    const notes =
      body.notes !== undefined && body.notes !== null
        ? body.notes.toString()
        : null;

    if (!id) {
      return NextResponse.json(
        { error: "Photo ID is required." },
        { status: 400 }
      );
    }

    if (!photoDate) {
      return NextResponse.json(
        { error: "Photo date is required." },
        { status: 400 }
      );
    }

    if (weekNumber !== null && Number.isNaN(weekNumber)) {
      return NextResponse.json(
        { error: "Week number must be a valid number." },
        { status: 400 }
      );
    }

    const updatedPhoto = await sql`
      UPDATE body_progress_photos
      SET
        photo_date = ${photoDate},
        week_number = ${weekNumber},
        notes = ${notes}
      WHERE id = ${id}
      RETURNING
        id,
        member_id,
        photo_url,
        photo_date,
        week_number,
        notes,
        created_at
    `;

    if (updatedPhoto.length === 0) {
      return NextResponse.json(
        { error: "Progress photo not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      photo: updatedPhoto[0],
    });
  } catch (error) {
    console.error("Update progress photo error:", error);

    return NextResponse.json(
      {
        error: "Failed to update progress photo.",
      },
      { status: 500 }
    );
  }
}