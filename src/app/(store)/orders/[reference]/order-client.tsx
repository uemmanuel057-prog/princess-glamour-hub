"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore, type CartLine } from "@/components/store/store-provider";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Check, Copy } from "lucide-react";

/** Live order tracking: re-fetches the server-rendered page on an interval. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <IconButton
      variant="ghost"
      size="sm"
      label={done ? `${label} copied` : `Copy ${label}`}
      icon={<Icon icon={done ? Check : Copy} />}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    />
  );
}

const SLUG = { PAYSTACK: "paystack", MONIEPOINT: "moniepoint", MONIEPOINT_TRANSFER: "moniepoint-transfer" } as const;

export function PayNow({
  reference,
  token,
  methods,
  transfer,
}: {
  reference: string;
  token?: string;
  methods: { method: "PAYSTACK" | "MONIEPOINT" | "MONIEPOINT_TRANSFER"; label: string }[];
  transfer?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(method: keyof typeof SLUG) {
    setBusy(method);
    setError(null);
    const res = await fetch(`/api/payments/${SLUG[method]}/initialize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, token }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Couldn't start the payment. Please try again.");
      setBusy(null);
      return;
    }
    if (data.redirectUrl) window.location.assign(data.redirectUrl);
    else {
      router.refresh();
      setBusy(null);
    }
  }

  return (
    <VStack gap={3}>
      <HStack gap={3} wrap="wrap">
        {methods.map((m) => (
          <Button
            key={m.method}
            variant="primary"
            label={m.method === "PAYSTACK" ? "Pay with Paystack" : "Pay with Moniepoint"}
            isLoading={busy === m.method}
            isDisabled={Boolean(busy) && busy !== m.method}
            onClick={() => start(m.method)}
          />
        ))}
        {transfer && (
          <Button
            label="Pay by bank transfer instead"
            isLoading={busy === "MONIEPOINT_TRANSFER"}
            isDisabled={Boolean(busy) && busy !== "MONIEPOINT_TRANSFER"}
            onClick={() => start("MONIEPOINT_TRANSFER")}
          />
        )}
      </HStack>
      {error && <Banner status="error" title={error} />}
    </VStack>
  );
}

export function ReceiptUpload({ reference, token }: { reference: string; token?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  const [senderName, setSenderName] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setStatus("error");
      setMsg("Choose your receipt (image or PDF) first.");
      return;
    }
    const fd = new FormData();
    fd.set("senderName", senderName);
    fd.set("file", file);
    if (token) fd.set("t", token);
    setStatus("sending");
    const res = await fetch(`/api/orders/${encodeURIComponent(reference)}/receipt`, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setStatus("done");
      router.refresh();
    } else {
      setStatus("error");
      setMsg(data.error ?? "Upload failed.");
    }
  }

  if (status === "done") return <Banner status="success" title="Thanks! We'll confirm your payment shortly." />;
  return (
    <form onSubmit={submit}>
      <VStack gap={3}>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
          <TextInput label="Sender name on transfer" isOptional value={senderName} onChange={(v) => setSenderName(v.slice(0, 120))} />
          <FileInput
            label="Receipt"
            description="Image or PDF, max 5 MB"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            maxSize={5 * 1024 * 1024}
            value={file}
            onChange={(f) => setFile(Array.isArray(f) ? (f[0] ?? null) : f)}
          />
        </Grid>
        <HStack>
          <Button type="submit" variant="primary" label="Upload receipt" isLoading={status === "sending"} />
        </HStack>
        {status === "error" && <Banner status="error" title={msg} />}
      </VStack>
    </form>
  );
}

export function Reorder({ variantIds }: { variantIds: { variantId: string; quantity: number }[] }) {
  const { addToCart, openDrawer, notify } = useStore();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="primary"
      label="Buy these again"
      isLoading={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch("/api/reorder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: variantIds }) });
        const data = (await res.json().catch(() => ({ lines: [] }))) as { lines: CartLine[] };
        data.lines.forEach(addToCart);
        setBusy(false);
        if (data.lines.length) openDrawer("cart");
        notify(data.lines.length < variantIds.length ? "Some items are no longer available" : "Added to your bag");
      }}
    />
  );
}
