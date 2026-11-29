import { NextResponse } from "next/server";
import { z } from "zod";
import { getProgrammes, saveProgrammes, upsertProgramme } from "@/lib/repo";
import { ProgrammeSchema } from "@/lib/schemas";
import { newId } from "@/lib/storage";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.toLowerCase() ?? "";
  const status = url.searchParams.get("status");
  let list = getProgrammes();
  if (q) list = list.filter((p) => [p.acronym, p.name, p.countries.join(" "), p.notes ?? ""].join(" ").toLowerCase().includes(q));
  if (status && status !== "all") list = list.filter((p) => p.status === status);
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = ProgrammeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const p = { id: newId("prog"), ...parsed.data } as any;
  upsertProgramme(p);
  return NextResponse.json(p, { status: 201 });
}