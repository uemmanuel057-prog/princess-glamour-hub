"use client";

import { useActionState, useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Minus, Plus } from "lucide-react";
import { adjustStock, nudgeStock, setStock, type StockState } from "../actions";
import { Field, Submit } from "../fields";

const REASONS = {
  add: [
    { value: "RESTOCK", label: "New stock received" },
    { value: "RETURN", label: "Customer return" },
    { value: "ADJUSTMENT", label: "Correction" },
  ],
  remove: [
    { value: "DAMAGED", label: "Damaged / lost" },
    { value: "ADJUSTMENT", label: "Correction" },
    { value: "RETURN", label: "Returned to supplier" },
  ],
};

type Mode = "add" | "remove" | "count";

export function StockControls({ variantId, sku, stock }: { variantId: string; sku: string; stock: number }) {
  const [open, setOpen] = useState<Mode | null>(null);
  const [qty, setQty] = useState<number | null>(null);
  const [reason, setReason] = useState<string>("RESTOCK");
  const [counted, setCounted] = useState<number | null>(stock);
  const [state, action] = useActionState<StockState, FormData>(async (prev, fd) => {
    const res = await adjustStock(variantId, prev, fd);
    if (res.ok) { setOpen(null); setQty(null); }
    return res;
  }, {});

  const openMode = (m: Mode | null) => {
    setOpen(m);
    if (m === "add" || m === "remove") setReason(REASONS[m][0].value);
    if (m === "count") setCounted(stock);
  };

  return (
    <VStack gap={2} hAlign="start">
      <HStack gap={1.5} vAlign="center" wrap="wrap">
        <form action={nudgeStock.bind(null, variantId, -1)}>
          <Button type="submit" label={`Remove one ${sku}`} icon={<Icon icon={Minus} />} isIconOnly size="sm" isDisabled={stock === 0} />
        </form>
        <Badge variant={stock === 0 ? "error" : stock <= 3 ? "warning" : "success"} label={`${stock} in stock`} />
        <form action={nudgeStock.bind(null, variantId, 1)}>
          <Button type="submit" label={`Add one ${sku}`} icon={<Icon icon={Plus} />} isIconOnly size="sm" />
        </form>
        <Selector
          label={`More stock actions for ${sku}`}
          isLabelHidden
          variant="ghost"
          size="sm"
          placeholder="More…"
          value={open ?? undefined}
          onChange={(v) => openMode((v as Mode) ?? null)}
          options={[
            { value: "add", label: "Add many" },
            { value: "remove", label: "Remove many" },
            { value: "count", label: "Stock-take" },
          ]}
        />
      </HStack>

      {(open === "add" || open === "remove") && (
        <form action={action}>
          <input type="hidden" name="dir" value={open} />
          <HStack gap={2} vAlign="end" wrap="wrap" hAlign="start">
            <NumberInput label="Quantity" htmlName="qty" value={qty} onChange={setQty} min={1} max={open === "remove" ? stock : 100000} isIntegerOnly isRequired width={110} hasAutoFocus />
            <Selector label="Reason" htmlName="reason" options={REASONS[open]} value={reason} onChange={(v) => setReason(v ?? REASONS[open][0].value)} width={190} />
            <Field name="note" label="Note" placeholder="Optional" width={160} />
            <Submit label={open === "add" ? `Add stock to ${sku}` : `Remove stock from ${sku}`} text={open === "add" ? "Add" : "Remove"} variant={open === "add" ? "primary" : "destructive"} />
            <Button label="Close" variant="ghost" onClick={() => openMode(null)} />
          </HStack>
        </form>
      )}

      {open === "count" && (
        <form action={async (fd) => { await setStock(variantId, fd); setOpen(null); }}>
          <HStack gap={2} vAlign="end" wrap="wrap" hAlign="start">
            <NumberInput label="Counted on shelf" description={sku} htmlName="stock" value={counted} onChange={setCounted} min={0} isIntegerOnly width={150} hasAutoFocus />
            <Submit label={`Save stock-take for ${sku}`} text="Save" />
            <Button label="Close" variant="ghost" onClick={() => openMode(null)} />
          </HStack>
        </form>
      )}

      {state.error && <Text color="inherit" type="supporting"><Badge variant="error" label={state.error} /></Text>}
      {state.ok && !state.error && <Text type="supporting" color="secondary">{state.ok}</Text>}
    </VStack>
  );
}
