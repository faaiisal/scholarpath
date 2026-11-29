import { NextResponse } from "next/server";
import { getProgramme, getProgrammes, saveProgrammes } from "@/lib/repo";
import { addAudit } from "@/lib/repo";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = getProgramme(id);
  if (!p) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(p);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const list = getProgrammes();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return NextResponse.json({ error: "not found" }, { status: 404 });
  const before = { ...list[idx] };
  const updated = { ...list[idx], ...body, id };
  list[idx] = updated;
  saveProgrammes(list);
  addAudit({ actor: "user", entity: "Programme", entityId: id, action: "update", before, after: updated });
  return NextResponse.json(updated);
}