"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { NIGERIAN_STATES } from "@/lib/site";

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  line1: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(60),
  state: z.enum(NIGERIAN_STATES as [string, ...string[]]),
});

export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const phone = String(fd.get("phone") ?? "").trim().slice(0, 20) || null;
  if (name.length >= 2) await db.user.update({ where: { id: user.id }, data: { name, phone } });
  refresh();
}

export async function addAddress(fd: FormData) {
  const user = await requireUser();
  const parsed = addressSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return;
  const count = await db.address.count({ where: { userId: user.id } });
  await db.address.create({ data: { ...parsed.data, userId: user.id, isDefault: count === 0 } });
  refresh();
}

export async function deleteAddress(id: string) {
  const user = await requireUser();
  await db.address.deleteMany({ where: { id, userId: user.id } }); // scoped to the owner
  refresh();
}

export async function makeDefault(id: string) {
  const user = await requireUser();
  await db.$transaction([
    db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    db.address.updateMany({ where: { id, userId: user.id }, data: { isDefault: true } }),
  ]);
  refresh();
}
