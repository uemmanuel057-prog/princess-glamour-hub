"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validators";

export type ReviewState = { ok?: boolean; error?: string };

export async function submitReview(_: ReviewState, fd: FormData): Promise<ReviewState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in to post a review." };

  const parsed = reviewSchema.safeParse({
    productId: fd.get("productId"),
    rating: fd.get("rating"),
    title: fd.get("title") || undefined,
    body: fd.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check your review." };

  // Verified = the reviewer has a paid (or later) order that contains this product.
  const bought = await db.orderItem.findFirst({
    where: {
      productId: parsed.data.productId,
      order: { userId: user.id, status: { in: ["PAID", "PROCESSING", "DISPATCHED", "DELIVERED"] } },
    },
    select: { id: true },
  });

  await db.review.upsert({
    where: { productId_userId: { productId: parsed.data.productId, userId: user.id } },
    update: { rating: parsed.data.rating, title: parsed.data.title, body: parsed.data.body, verified: Boolean(bought) },
    create: { ...parsed.data, userId: user.id, verified: Boolean(bought) },
  });
  refresh();
  return { ok: true };
}
