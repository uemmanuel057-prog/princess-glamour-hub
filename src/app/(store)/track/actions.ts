"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export type TrackState = { error?: string };

export async function trackOrder(_: TrackState, fd: FormData): Promise<TrackState> {
  const reference = String(fd.get("reference") ?? "").trim().toUpperCase();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^PGH-[A-Z0-9]{8}$/.test(reference) || !email) return { error: "Check your order reference (e.g. PGH-7K2M9QAB) and email." };

  const order = await db.order.findUnique({ where: { reference }, select: { email: true, accessToken: true } });
  // Same message whether the reference or the email is wrong, so neither can be probed.
  if (!order || order.email.toLowerCase() !== email) return { error: "We couldn't find an order with those details." };
  redirect(`/orders/${reference}?t=${order.accessToken}`);
}
