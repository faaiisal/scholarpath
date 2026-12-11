import { NextResponse } from "next/server";

import { buildCompatibilityReport } from "@/lib/compatibility";
import { toPublicProgramme } from "@/lib/public-programme";
import { getProgramme } from "@/lib/repo";
import { getSession, unauthorizedResponse } from "@/lib/server-session";

// Applicant-facing academic compatibility diagnostic.
//
// Trust model: this handler runs on the server. It confirms a session, reads
// the public catalogue record locally, and fetches the applicant's own data
// from the Express API by forwarding the caller's session cookie. The backend
// derives ownership from that session — no applicant data is trusted from the
// client and nothing applicant-private is ever baked into public responses.
// Reports are computed fresh on every request and never persisted, so they
// can never go stale against profile or catalogue changes.

function apiOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

async function fetchApplicantItems(
  origin: string,
  cookie: string,
  path: string
): Promise<unknown[]> {
  const res = await fetch(`${origin}/api/applicant${path}`, {
    method: "GET",
    headers: { cookie },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`applicant fetch failed: ${res.status}`);
  const body = (await res.json()) as { items?: unknown };
  return Array.isArray(body.items) ? body.items : [];
}

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return unauthorizedResponse();
  if (session.user.role && session.user.role !== "applicant") {
    return NextResponse.json(
      { success: false, error: "forbidden", message: "Applicant accounts only." },
      { status: 403 }
    );
  }

  const programmeId = new URL(request.url).searchParams.get("programmeId")?.trim() ?? "";
  if (!programmeId) {
    return NextResponse.json(
      { success: false, error: "invalid_request", message: "programmeId is required." },
      { status: 400 }
    );
  }

  const stored = getProgramme(programmeId);
  if (!stored) {
    return NextResponse.json(
      { success: false, error: "not_found", message: "Programme not found." },
      { status: 404 }
    );
  }

  const origin = apiOrigin();
  const cookie = request.headers.get("cookie");
  if (!origin || !cookie) {
    return NextResponse.json(
      { success: false, error: "unavailable", message: "Applicant data service is unavailable." },
      { status: 502 }
    );
  }

  try {
    const [education, languages, experience] = await Promise.all([
      fetchApplicantItems(origin, cookie, "/education?limit=100"),
      fetchApplicantItems(origin, cookie, "/languages?limit=100"),
      fetchApplicantItems(origin, cookie, "/experience?limit=100"),
    ]);

    const report = buildCompatibilityReport(toPublicProgramme(stored), {
      education: education as never,
      languages: languages as never,
      experience: experience as never,
    });

    return NextResponse.json(
      { success: true, report },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "unavailable", message: "Could not load your saved profile data." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
