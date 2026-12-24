import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getViewableOrder } from "@/lib/orders";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);

/** Customer uploads a bank-transfer receipt for a pending Moniepoint transfer order. */
export async function POST(req: Request, ctx: RouteContext<"/api/orders/[reference]/receipt">) {
  const { reference } = await ctx.params;
  const fd = await req.formData().catch(() => null);
  if (!fd) return NextResponse.json({ error: "Invalid upload." }, { status: 400 });

  const token = typeof fd.get("t") === "string" ? (fd.get("t") as string) : undefined;
  const order = await getViewableOrder(reference, await getCurrentUser(), token);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "PENDING_PAYMENT") return NextResponse.json({ error: "This order is already confirmed." }, { status: 409 });
  if (order.proofs.length >= 5) return NextResponse.json({ error: "We already have several receipts for this order. Please message us on WhatsApp." }, { status: 429 });

  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That file is larger than 5 MB." }, { status: 413 });
  if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "Upload a PNG, JPG, WebP or PDF." }, { status: 415 });

  const senderName = String(fd.get("senderName") ?? "").trim().slice(0, 120) || null;
  await db.paymentProof.create({
    data: {
      orderId: order.id,
      fileName: file.name.slice(0, 120),
      mimeType: file.type,
      data: new Uint8Array(await file.arrayBuffer()),
      senderName,
    },
  });
  await db.order.update({ where: { id: order.id }, data: { needsAttention: true } });
  return NextResponse.json({ ok: true });
}
