import { NextResponse } from "next/server";
import cloudinary from "@/app/lib/cloudinary";
import { sql } from "@/app/lib/db";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const file = formData.get("file");
    const memberId = formData.get("memberId")?.toString();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (!memberId) {
      return NextResponse.json(
        { error: "Member ID is required." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image files are allowed." },
        { status: 400 }
      );
    }

    // Check that the member exists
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
            folder: "wellness-club/profile-photos",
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

    // Save Cloudinary URL in PostgreSQL
    await sql`
      UPDATE members
      SET profile_image = ${result.secure_url}
      WHERE id = ${memberId}
    `;

    return NextResponse.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    console.error("Profile photo upload error:", error);

    return NextResponse.json(
      { error: "Failed to upload profile photo." },
      { status: 500 }
    );
  }
}