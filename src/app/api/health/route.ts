import { NextResponse } from "next/server";
import { createSuccessResponse, generateRequestId } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = generateRequestId();
  const payload = {
    status: "ok",
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(createSuccessResponse(payload, requestId));
}
