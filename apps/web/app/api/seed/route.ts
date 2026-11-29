import { NextResponse } from "next/server";
import { CorruptDataError } from "@/lib/storage";
import { getProfile, getProgrammes, getApplications, getDocuments } from "@/lib/repo";
import { seedDefaults } from "@/lib/seeding";

function corruptResponse(err: CorruptDataError) {
  return NextResponse.json(
    { error: "corrupt_data", file: err.file, message: err.message },
    { status: 409 }
  );
}

// Non-destructive: creates only missing records. Never overwrites existing data.
export async function POST() {
  try {
    const summary = seedDefaults();
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    if (err instanceof CorruptDataError) return corruptResponse(err);
    throw err;
  }
}

export async function GET() {
  try {
    return NextResponse.json({
      profile: getProfile().id,
      programmes: getProgrammes().length,
      applications: getApplications().length,
      documents: getDocuments().length,
    });
  } catch (err) {
    if (err instanceof CorruptDataError) return corruptResponse(err);
    throw err;
  }
}
