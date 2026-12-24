"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { cropAround, LookPhotoError, makeLookPhoto } from "@/lib/look-photo";

export type LookFormState = { error?: string; ok?: string; id?: string };

const MAX_BYTES = 12 * 1024 * 1024;
const PinInput = z.object({
  label: z.string().trim().min(1, "Every pin needs a name.").max(80),
  productId: z.string().nullable(),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  zoom: z.number().min(0.1).max(1),
});

/** Creates or updates a runway look: text, order, visibility, an optional new photo, and all its pins. */
export async function saveLook(lookId: string | null, fd: FormData): Promise<LookFormState> {
  await requireAdmin();
  const title = String(fd.get("title") ?? "").trim();
  if (!title) return { error: "Give the look a name." };

  const pins = z.array(PinInput).max(12, "Use at most 12 pins.").safeParse(JSON.parse(String(fd.get("pins") ?? "[]")));
  if (!pins.success) return { error: pins.error.issues[0]?.message ?? "Check the pins." };
  const productIds = [...new Set(pins.data.flatMap((p) => (p.productId ? [p.productId] : [])))];
  if ((await db.product.count({ where: { id: { in: productIds } } })) !== productIds.length) return { error: "One of the pinned products no longer exists." };

  let photo: Awaited<ReturnType<typeof makeLookPhoto>> | null = null;
  const file = fd.get("photo");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return { error: "The photo is over 12 MB. Use a smaller file." };
    try {
      photo = await makeLookPhoto(Buffer.from(await file.arrayBuffer()));
    } catch (e) {
      return { error: e instanceof LookPhotoError ? e.message : "We couldn't read that photo. Upload a PNG or WebP." };
    }
  }
  if (!lookId && !photo) return { error: "Add the model photo." };

  const data = {
    title,
    subtitle: String(fd.get("subtitle") ?? "").trim(),
    modelAlt: String(fd.get("modelAlt") ?? "").trim() || title,
    sortOrder: Number.parseInt(String(fd.get("sortOrder") ?? "0"), 10) || 0,
    isActive: fd.get("isActive") === "on",
    ...(photo ? { photo: new Uint8Array(photo.webp), width: photo.width, height: photo.height } : {}),
  };
  const pinRows = pins.data.map((p, i) => {
    const [cropX, cropY, cropW, cropH] = cropAround([p.x, p.y], p.zoom);
    return { n: i + 1, label: p.label, productId: p.productId, x: p.x, y: p.y, cropX, cropY, cropW, cropH };
  });

  const look = await db.$transaction(async (tx) => {
    const saved = lookId
      ? await tx.look.update({ where: { id: lookId }, data, select: { id: true } })
      : await tx.look.create({ data: data as typeof data & { photo: Uint8Array }, select: { id: true } });
    await tx.lookPin.deleteMany({ where: { lookId: saved.id } });
    if (pinRows.length) await tx.lookPin.createMany({ data: pinRows.map((p) => ({ ...p, lookId: saved.id })) });
    return saved;
  });

  if (!lookId) redirect(`/admin/lookbook/${look.id}?created=1`);
  return { ok: photo ? "Saved with the new photo. Check the pins still sit on the right pieces." : "Saved. The runway shows it now.", id: look.id };
}

export async function deleteLook(lookId: string) {
  await requireAdmin();
  await db.look.delete({ where: { id: lookId } });
  redirect("/admin/lookbook");
}
