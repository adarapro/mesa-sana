import { NextResponse } from "next/server";
import { getServerViewer } from "@/lib/server-session";

export async function GET() {
  const viewer = await getServerViewer();
  return NextResponse.json({ ok: true, viewer });
}
