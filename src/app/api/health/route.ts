import { NextResponse } from "next/server";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const model = process.env.GEMINI_MODEL || "gemini-helium";

  return NextResponse.json({
    ok: true,
    geminiConfigured,
    model,
  });
}
