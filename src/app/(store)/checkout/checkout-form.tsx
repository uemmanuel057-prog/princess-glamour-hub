"use client";

import Image from "next/image";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { naira } from "@/lib/money";
import { NIGERIAN_STATES, site } from "@/lib/site";
import { cartWhatsAppMessage, whatsappLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/primitives";
import type { Quote } from "@/lib/pricing";

type Method = { method: "PAYSTACK" | "MONIEPOINT" | "MONIEPOINT_TRANSFER"; label: string };

type Initial = { email: string; customerName: string; phone: string; addressLine: string; city: string; state: string; notes: string };

const METHOD_HELP: Record<Method["method"], string> = {
  PAYSTACK: "Pay instantly by card, bank transfer or USSD on Paystack's secure page.",
  MONIEPOINT: "Pay instantly on Moniepoint's secure checkout page.",
  MONIEPOINT_TRANSFER: "Transfer to our Moniepoint business account. We confirm and dispatch once it lands.",
};

export function CheckoutForm({ methods, transferBank, signedIn, initial }: { methods: Method[]; transferBank: string; signedIn: boolean; initial: Initial }) {
  const { cart, ready, clearCart } = useStore();
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [promo, setPromo] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [method, setMethod] = useState<Method["method"] | "">(methods[0]?.method ?? "");
  const [isReseller, setIsReseller] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const items = useMemo(() => cart.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), [cart]);

  // Server-side quote: prices, stock, promo and delivery fee always come from the database.
  useEffect(() => {
    if (!ready || !items.length) return;
    const ctrl = new AbortController();
    fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, promoCode: appliedPromo || null, state: form.state || null }),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((q: Quote | null) => q && setQuote(q))
      .catch(() => {});
    return () => ctrl.abort();
  }, [items, appliedPromo, form.state, ready]);

  const set = (k: keyof Initial) => (value: string | null) => setForm((f) => ({ ...f, [k]: value ?? "" }));
  const missing = (["email", "customerName", "phone", "addressLine", "city", "state"] as const).filter((k) => !form[k].trim());
  const LABELS: Record<(typeof missing)[number], string> = {
    email: "email", customerName: "full name", phone: "phone", addressLine: "street address", city: "city", state: "state",
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing.length) return setError(`Please fill in your ${missing.map((k) => LABELS[k]).join(", ")}.`);
    if (!method) return setError("Choose how you'd like to pay.");
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items, promoCode: appliedPromo || undefined, paymentMethod: method, isReseller, saveAddress }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      clearCart();
      if (data.redirectUrl) {
        window.location.assign(data.redirectUrl);
      } else {
        router.push(data.orderUrl + (data.warning ? "&warn=1" : ""));
      }
    } catch {
      setError("Network problem. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  if (!ready) return <Skeleton height={384} radius={4} />;

  if (!cart.length) {
    return (
      <Card padding={10}>
        <EmptyState title="Your bag is empty" description="Add a piece or two, then come back to check out." actions={<Button label="Continue shopping" variant="primary" href="/shop" />} />
      </Card>
    );
  }

  const waText = cartWhatsAppMessage(
    cart.map((l) => ({ name: l.name, variant: l.variantLabel, unitPrice: l.unitPrice, quantity: l.quantity, url: `${site.url}/product/${l.slug}` })),
    { subtotal: quote?.subtotal ?? 0, notes: form.notes },
  );

  const payLabel = submitting ? "Placing order…" : method === "MONIEPOINT_TRANSFER" ? "Place order & get transfer details" : `Pay ${quote ? naira(quote.total) : ""}`;

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_420px]">
      <VStack gap={8}>
        <Card padding={6}>
          <VStack gap={5}>
            <Heading level={2} className="font-display text-3xl">Your details</Heading>
            {!signedIn && (
              <Text as="p" color="secondary">
                Have an account? <Link href="/login?next=/checkout">Sign in</Link> for faster checkout and order history.
              </Text>
            )}
            <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
              <TextInput label="Email" isRequired type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set("email")} />
              <TextInput label="Full name" isRequired autoComplete="name" value={form.customerName} onChange={set("customerName")} />
              <TextInput label="Phone (WhatsApp)" isRequired type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set("phone")} placeholder="0901 816 6066" />
            </Grid>
          </VStack>
        </Card>

        <Card padding={6}>
          <VStack gap={5}>
            <Heading level={2} className="font-display text-3xl">Delivery</Heading>
            <TextInput label="Street address" isRequired autoComplete="street-address" value={form.addressLine} onChange={set("addressLine")} />
            <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
              <TextInput label="City / town" isRequired autoComplete="address-level2" value={form.city} onChange={set("city")} />
              <Selector
                label="State"
                isRequired
                hasSearch
                placeholder="Choose your state"
                options={[...NIGERIAN_STATES]}
                value={form.state || undefined}
                onChange={set("state")}
              />
            </Grid>
            <TextArea
              label="Order notes"
              isOptional
              value={form.notes}
              onChange={(v) => set("notes")(v.slice(0, 500))}
              placeholder="Landmark, preferred delivery time, gift message…"
            />
            {quote?.shipping && (
              <Text as="p">
                <Text weight="semibold">{naira(quote.shipping.fee)}</Text> delivery to {form.state} · {quote.shipping.etaDays}
              </Text>
            )}
            <VStack gap={3}>
              <CheckboxInput
                label="I'm buying to resell"
                description="We'll contact you about reseller pricing."
                value={isReseller}
                onChange={setIsReseller}
              />
              {signedIn && <CheckboxInput label="Save this address to my account" value={saveAddress} onChange={setSaveAddress} />}
            </VStack>
          </VStack>
        </Card>

        <Card padding={6}>
          <VStack gap={5}>
            <Heading level={2} className="font-display text-3xl">Payment</Heading>
            {methods.length === 0 ? (
              <Text>Online payment isn&apos;t set up yet. Please order on WhatsApp.</Text>
            ) : (
              <RadioList label="Payment method" isLabelHidden value={method} onChange={(v: string) => setMethod(v as Method["method"])}>
                {methods.map((m) => (
                  <RadioListItem
                    key={m.method}
                    value={m.method}
                    label={m.method === "MONIEPOINT_TRANSFER" ? `Bank transfer (${transferBank})` : m.label}
                    description={METHOD_HELP[m.method]}
                  />
                ))}
              </RadioList>
            )}
          </VStack>
        </Card>
      </VStack>

      <VStack gap={5} className="h-fit lg:sticky lg:top-32">
        <Card padding={6}>
          <VStack gap={4}>
            <Heading level={2} className="font-display text-3xl">Order summary</Heading>
            <List hasDividers edge="flush" density="compact">
              {(quote?.lines ?? []).map((l) => (
                <ListItem
                  key={l.variantId}
                  align="start"
                  startContent={
                    <span className="relative block h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-black">
                      {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
                    </span>
                  }
                  label={l.productName}
                  description={[l.variantLabel, `Qty ${l.quantity}`].filter(Boolean).join(" · ")}
                  endContent={<Text hasTabularNumbers>{naira(l.lineTotal)}</Text>}
                />
              ))}
            </List>
            {quote?.problems.map((p) => <Banner key={p} status="warning" title={p} />)}

            <HStack gap={2} vAlign="end">
              <TextInput label="Promo code" isLabelHidden placeholder="Promo code" autoCapitalize="characters" value={promo} onChange={(v) => setPromo(v.toUpperCase())} width="100%" />
              <Button label="Apply" onClick={() => setAppliedPromo(promo.trim())} />
            </HStack>
            {appliedPromo && quote?.promoError && <Banner status="error" title={quote.promoError} />}
            {quote?.promo && <Banner status="success" title={`${quote.promo.code} applied${quote.promo.description ? `: ${quote.promo.description}` : ""}`} />}

            <Divider />
            <VStack gap={2}>
              <HStack hAlign="between"><Text color="secondary">Subtotal</Text><Text hasTabularNumbers>{quote ? naira(quote.subtotal) : "…"}</Text></HStack>
              {quote && quote.discount > 0 && (
                <HStack hAlign="between"><Text color="secondary">Discount</Text><Text hasTabularNumbers>−{naira(quote.discount)}</Text></HStack>
              )}
              <HStack hAlign="between"><Text color="secondary">Delivery</Text><Text hasTabularNumbers>{quote?.shipping ? naira(quote.shipping.fee) : "Choose state"}</Text></HStack>
              <Divider />
              <HStack hAlign="between"><Text type="large" weight="semibold">Total</Text><Text type="large" weight="semibold" hasTabularNumbers>{quote ? naira(quote.total) : "…"}</Text></HStack>
            </VStack>

            {error && <Banner status="error" title={error} />}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              width="100%"
              label={payLabel}
              isLoading={submitting}
              isDisabled={!quote?.lines.length || !methods.length}
            />
            <Text type="supporting" color="secondary" justify="center">Card details are entered on the payment provider&apos;s secure page. We never see them.</Text>
          </VStack>
        </Card>
        <Button
          label="Prefer WhatsApp? Order this bag there"
          size="lg"
          width="100%"
          icon={<WhatsAppIcon className="h-4 w-4" />}
          href={whatsappLink(waText)}
          target="_blank"
          rel="noopener noreferrer"
        />
      </VStack>
    </form>
  );
}
