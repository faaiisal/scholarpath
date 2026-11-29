import { NextResponse } from "next/server";
import { getAudit } from "@/lib/repo";
export async function GET() { return NextResponse.json(getAudit()); }