"use client";

import { useState, useTransition } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { NIGERIAN_STATES } from "@/lib/site";
import { addAddress, updateProfile } from "./actions";

export function ProfileForm({ name: initialName, phone: initialPhone, email }: { name: string; phone: string; email: string }) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("name", name);
        fd.set("phone", phone);
        start(async () => {
          await updateProfile(fd);
          setSaved(true);
        });
      }}
    >
      <VStack gap={3}>
        <TextInput label="Name" isRequired autoComplete="name" value={name} onChange={(v) => { setName(v); setSaved(false); }} />
        <TextInput label="Phone" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(v) => { setPhone(v); setSaved(false); }} />
        <Text type="supporting" color="secondary">Email: {email}</Text>
        <VStack gap={2} hAlign="start">
          <Button type="submit" variant="primary" size="sm" label="Save profile" isLoading={pending} isDisabled={!name.trim()} />
          {saved && <Text type="supporting" color="secondary" role="status">Saved.</Text>}
        </VStack>
      </VStack>
    </form>
  );
}

export function AddressForm({ name, phone }: { name: string; phone: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ fullName: name, phone, line1: "", city: "", state: "" });
  const [pending, start] = useTransition();
  const set = (k: keyof typeof f) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? "" }));
  const ready = Object.values(f).every((v) => v.trim());

  if (!open) return <Button size="sm" label="Add an address" onClick={() => setOpen(true)} />;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        Object.entries(f).forEach(([k, v]) => fd.set(k, v));
        start(async () => {
          await addAddress(fd);
          setF({ fullName: name, phone, line1: "", city: "", state: "" });
          setOpen(false);
        });
      }}
    >
      <VStack gap={3}>
        <TextInput label="Full name" isRequired autoComplete="name" value={f.fullName} onChange={set("fullName")} />
        <TextInput label="Phone" isRequired type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={set("phone")} />
        <TextInput label="Street address" isRequired autoComplete="street-address" value={f.line1} onChange={set("line1")} />
        <TextInput label="City / town" isRequired autoComplete="address-level2" value={f.city} onChange={set("city")} />
        <Selector label="State" isRequired hasSearch placeholder="Choose your state" options={[...NIGERIAN_STATES]} value={f.state || undefined} onChange={set("state")} />
        <VStack gap={2} hAlign="start">
          <Button type="submit" variant="primary" size="sm" label="Save address" isLoading={pending} isDisabled={!ready} />
          <Button variant="ghost" size="sm" label="Cancel" onClick={() => setOpen(false)} />
        </VStack>
      </VStack>
    </form>
  );
}
