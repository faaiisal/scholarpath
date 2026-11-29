import { NextResponse } from "next/server";
import { getApplications, saveApplications } from "@/lib/repo";

export async function GET() {
  return NextResponse.json(getApplications());
}

export async function PUT(req: Request) {
  const body = await req.json();
  const list = getApplications();
  const idx = list.findIndex((a) => a.programmeId === body.programmeId);
  if (idx < 0) return NextResponse.json({ error: "not found" }, { status: 404 });
  list[idx] = { ...list[idx], ...body, updatedAt: new Date().toISOString() };
  saveApplications(list);
  return NextResponse.json(list[idx]);
}