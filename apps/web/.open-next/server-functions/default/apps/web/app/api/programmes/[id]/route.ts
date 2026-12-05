import { NextResponse } from "next/server";
import { getProgramme } from "@/lib/repo";
import { toPublicProgramme } from "@/lib/public-programme";
import {
  getSession,
  programmeWritesDisabledResponse,
  unauthorizedResponse,
} from "@/lib/server-session";

// Public read: only the projected programme fields are returned, never the
// applicant-owned `status`, `personalNotes` or `personalDeadlineOverride`.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = getProgramme(id);
  if (!p) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(toPublicProgramme(p));
}

// Programme writes are disabled until role-based permissions exist. A valid
// session is still denied (403); there is no admin bypass. The body is never read.
export async function PUT(request: Request, _context: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return unauthorizedResponse();
  return programmeWritesDisabledResponse();
}
