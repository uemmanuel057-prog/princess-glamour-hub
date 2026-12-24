import { NextResponse } from "next/server";
import { shippingForState } from "@/lib/pricing";
import { NIGERIAN_STATES } from "@/lib/site";

export async function GET(req: Request) {
  const state = new URL(req.url).searchParams.get("state");
  if (!state || !NIGERIAN_STATES.includes(state)) return NextResponse.json({ error: "Unknown state" }, { status: 400 });
  const rate = await shippingForState(state);
  return rate ? NextResponse.json(rate) : NextResponse.json({ error: "No rate" }, { status: 404 });
}
