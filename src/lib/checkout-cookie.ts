import "server-only";
import { site } from "@/lib/site";
import { cookies } from "next/headers";

/**
 * After checkout we remember the guest's latest order in an httpOnly cookie, so the payment
 * provider's redirect back to /checkout/return can show the order without exposing its token in a URL
 * that anyone could construct.
 */
const NAME = "pgh_last_order";

export async function rememberOrder(reference: string, token: string) {
  (await cookies()).set(NAME, `${reference}:${token}`, {
    httpOnly: true,
    secure: site.url.startsWith("https:"), // plain-http LAN testing would otherwise drop the cookie
    sameSite: "lax", // must survive the top-level redirect back from Paystack / Monnify
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function rememberedToken(reference: string) {
  const v = (await cookies()).get(NAME)?.value;
  if (!v) return null;
  const [ref, token] = v.split(":");
  return ref === reference ? token : null;
}
