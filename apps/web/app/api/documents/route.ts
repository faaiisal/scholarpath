import { NextResponse } from "next/server";
import { getDocuments } from "@/lib/repo";
export async function GET() { return NextResponse.json(getDocuments()); }