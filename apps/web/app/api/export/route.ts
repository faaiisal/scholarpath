import { NextResponse } from "next/server";
import { getProfile, getProgrammes, getApplications, getDocuments, getAudit } from "@/lib/repo";

export async function GET() {
  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    profile: getProfile(),
    programmes: getProgrammes(),
    applications: getApplications(),
    documents: getDocuments(),
    audit: getAudit(),
  });
}