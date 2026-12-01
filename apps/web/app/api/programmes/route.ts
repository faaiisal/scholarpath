import { NextResponse } from "next/server";
import { getProgrammes } from "@/lib/repo";
import { toPublicProgramme } from "@/lib/public-programme";
import {
  getSession,
  programmeWritesDisabledResponse,
  unauthorizedResponse,
} from "@/lib/server-session";

// Programme reads are public scholarship data. Responses are projected to the
// public field set so the applicant-owned fields stored on the same record
// (`status`, `personalNotes`, `personalDeadlineOverride`) never leave the server.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.toLowerCase() ?? "";
  let list = getProgrammes();
  // Search only public scholarship fields. `notes` is internal editorial data
  // and must never influence membership of a public result set.
  if (q) {
    list = list.filter((p) =>
      [p.acronym, p.name, p.countries.join(" "), p.consortium.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }
  return NextResponse.json(list.map(toPublicProgramme));
}

// Programme writes are disabled until role-based permissions exist. A valid
// session is still denied (403); there is no admin bypass. The body is never read.
export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return unauthorizedResponse();
  return programmeWritesDisabledResponse();
}
