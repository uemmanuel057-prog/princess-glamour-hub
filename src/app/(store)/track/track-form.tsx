"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { trackOrder, type TrackState } from "./actions";

export function TrackForm() {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, {});
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  return (
    <form action={action}>
      <VStack gap={4}>
        <TextInput label="Order reference" isRequired htmlName="reference" placeholder="PGH-XXXXXXXX" autoCapitalize="characters" value={reference} onChange={(v) => setReference(v.toUpperCase())} />
        <TextInput label="Email" isRequired type="email" htmlName="email" autoComplete="email" inputMode="email" value={email} onChange={setEmail} />
        {state.error && <Banner status="error" title={state.error} />}
        <Button type="submit" variant="primary" size="lg" width="100%" label={pending ? "Finding your order…" : "Track order"} isLoading={pending} />
      </VStack>
    </form>
  );
}
