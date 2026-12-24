"use server";

import { db } from "@/lib/db";
import { wholesaleSchema } from "@/lib/validators";

export type WholesaleState = { ok?: boolean; error?: string };

export async function submitWholesale(_: WholesaleState, fd: FormData): Promise<WholesaleState> {
  const raw = Object.fromEntries(["name", "phone", "email", "businessName", "location", "interests", "budget", "message"].map((k) => [k, String(fd.get(k) ?? "") || undefined]));
  const parsed = wholesaleSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  await db.wholesaleInquiry.create({ data: { ...parsed.data, email: parsed.data.email || null } });
  return { ok: true };
}
