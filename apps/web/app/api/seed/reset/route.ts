import { NextResponse } from "next/server";
import { CorruptDataError } from "@/lib/storage";
import { resetToSeed } from "@/lib/seeding";

// Destructive and explicit. Backs up all four data files to data/backups/<timestamp>/
// before replacing them with seed data. Audit history is kept.
// Requires body: {"confirm":"RESET"}
export async function POST(req: Request) {
  let body: { confirm?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  try {
    const result = resetToSeed(body.confirm);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof CorruptDataError) {
      return NextResponse.json(
        { error: "corrupt_data", file: err.file, message: err.message },
        { status: 409 }
      );
    }
    const message = err instanceof Error ? err.message : "reset failed";
    return NextResponse.json({ error: "reset_refused", message }, { status: 400 });
  }
}
