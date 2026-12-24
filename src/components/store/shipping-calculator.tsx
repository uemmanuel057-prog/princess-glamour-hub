"use client";

import { useState } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { NIGERIAN_STATES } from "@/lib/site";
import { naira } from "@/lib/money";

export function ShippingCalculator() {
  const [state, setState] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<{ fee: number; zone: string; etaDays: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function check(s: string | null) {
    setState(s ?? undefined);
    setResult(null);
    if (!s) return;
    setLoading(true);
    const res = await fetch(`/api/shipping?state=${encodeURIComponent(s)}`);
    setResult(res.ok ? await res.json() : null);
    setLoading(false);
  }

  return (
    <Card variant="muted">
      <VStack gap={3}>
        <Selector label="Deliver to" placeholder="Choose your state" hasSearch options={[...NIGERIAN_STATES]} value={state} onChange={check} />
        <Text as="p" aria-live="polite">
          {loading ? "Checking…" : result ? (
            <>
              <Text color="accent" weight="semibold">{naira(result.fee)}</Text> · {result.etaDays} <Text color="secondary">({result.zone})</Text>
            </>
          ) : (
            <Text color="secondary">Pick a state to see the delivery fee.</Text>
          )}
        </Text>
      </VStack>
    </Card>
  );
}
