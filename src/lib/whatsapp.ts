import { site } from "./site";
import { naira } from "./money";

export type WhatsAppLine = {
  name: string;
  variant?: string | null;
  unitPrice: number; // kobo
  quantity: number;
  url?: string;
};

export function whatsappLink(text: string, number = site.whatsappNumber) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** Message for a single product ("Order on WhatsApp" on a product page). */
export function productWhatsAppMessage(line: WhatsAppLine) {
  return [
    `Hello ${site.name}! I'd like to order:`,
    ``,
    `• ${line.name}${line.variant ? ` (${line.variant})` : ""}`,
    `  Qty: ${line.quantity} × ${naira(line.unitPrice)}`,
    line.url ? `  Link: ${line.url}` : "",
    ``,
    `Is it available?`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}

/** Message for a whole cart. */
export function cartWhatsAppMessage(lines: WhatsAppLine[], extra?: { subtotal: number; notes?: string }) {
  const body = lines.map(
    (l, i) =>
      `${i + 1}. ${l.name}${l.variant ? ` (${l.variant})` : ""}: ${l.quantity} × ${naira(l.unitPrice)}${
        l.url ? `\n   ${l.url}` : ""
      }`,
  );
  return [
    `Hello ${site.name}! I'd like to order these items:`,
    ``,
    ...body,
    ``,
    extra ? `Subtotal: ${naira(extra.subtotal)}` : "",
    extra?.notes ? `Note: ${extra.notes}` : "",
    `Please confirm availability and delivery fee. Thank you!`,
  ]
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n");
}
