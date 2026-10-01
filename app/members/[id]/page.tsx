import { sql } from "@/app/lib/db";
import { notFound } from "next/navigation";

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const result = await sql`
    SELECT id, name, phone, age, gender, created_at
    FROM members
    WHERE id = ${id}
  `;

  if (result.length === 0) {
    notFound();
  }

  const member = result[0];

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Member Profile
        </h1>

        <p className="mt-2 text-gray-600">
          View member information.
        </p>

        <div className="mt-8 rounded-xl bg-white p-8 shadow">
          <h2 className="text-2xl font-bold text-gray-900">
            {member.name}
          </h2>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="mt-1 font-medium">{member.phone}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Age</p>
              <p className="mt-1 font-medium">{member.age}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Gender</p>
              <p className="mt-1 font-medium">{member.gender}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Member Since</p>
              <p className="mt-1 font-medium">
                {new Date(member.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}