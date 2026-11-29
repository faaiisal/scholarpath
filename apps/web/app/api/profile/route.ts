import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfile, saveProfile } from "@/lib/repo";
import { ProfileUpdateSchema } from "@/lib/schemas";

export async function GET() {
  return NextResponse.json(getProfile());
}

export async function PUT(req: Request) {
  const body = await req.json();
  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const p = getProfile();
  Object.assign(p, parsed.data);
  saveProfile(p);
  return NextResponse.json(p);
}