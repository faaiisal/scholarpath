import { NextResponse } from "next/server";
import { saveProfile, saveProgrammes, saveApplications, saveDocuments } from "@/lib/repo";

export async function POST(req: Request) {
  const body = await req.json();
  if (body.profile) saveProfile(body.profile);
  if (Array.isArray(body.programmes)) saveProgrammes(body.programmes);
  if (Array.isArray(body.applications)) saveApplications(body.applications);
  if (Array.isArray(body.documents)) saveDocuments(body.documents);
  return NextResponse.json({ ok: true });
}