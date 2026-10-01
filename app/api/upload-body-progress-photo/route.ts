import { NextResponse } from "next/server";
import cloudinary from "@/app/lib/cloudinary";
import { sql } from "@/app/lib/db";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const file = formData.get("file");
    const memberId = formData.get("memberId")?.toString();
    const photoDate =
      formData.get("photoDate")?.toString() || null;
    const weekNumber =
      formData.get("weekNumber")?.toString() || null;
    const notes =
      formData.get("notes")?.toString() || null;

    // Check file
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    // Check member
    if (!memberId) {
      return NextResponse.json(
        { error: "Member ID is required." },
        { status: 400 }
      );
    }

    // Check image type
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image files are allowed." },
        { status: 400 }
      );
    }

    // Check member exists
    const members = await sql`
      SELECT id
      FROM members
      WHERE id = ${memberId}
    `;

    if (members.length === 0) {
      return NextResponse.json(
        { error: "Member not found." },
        { status: 404 }
      );
    }

    // Convert image to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Cloudinary
    const result = await new Promise<any>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "wellness-club/body-progress",
            resource_type: "image",
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        )
        .end(buffer);
    });

    // Save photo information in PostgreSQL
    const savedPhoto = await sql`
      INSERT INTO body_progress_photos (
        member_id,
        photo_url,
        photo_date,
        week_number,
        notes
      )
      VALUES (
        ${memberId},
        ${result.secure_url},
        COALESCE(${photoDate}, CURRENT_DATE),
        ${weekNumber ? Number(weekNumber) : null},
        ${notes}
      )
      RETURNING
        id,
        member_id,
        photo_url,
        photo_date,
        week_number,
        notes,
        created_at
    `;

    return NextResponse.json({
      success: true,
      photo: savedPhoto[0],
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    console.error(
      "Body progress photo upload error:",
      error
    );

    return NextResponse.json(
      {
        error: "Failed to upload body progress photo.",
      },
      { status: 500 }
    );
  }
}