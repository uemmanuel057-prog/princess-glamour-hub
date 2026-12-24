"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Crosshair, Plus, Trash2 } from "lucide-react";
import { deleteLook, saveLook, type LookFormState } from "./actions";

type Pin = { label: string; productId: string | null; x: number; y: number; zoom: number };
type LookValues = {
  id?: string;
  title: string;
  subtitle: string;
  modelAlt: string;
  sortOrder: number;
  isActive: boolean;
  photoUrl?: string;
  pins: Pin[];
};

const NO_PRODUCT = "none";
const ZOOMS = [
  { value: "0.18", label: "Small" },
  { value: "0.32", label: "Medium" },
  { value: "0.55", label: "Large" },
  { value: "0.75", label: "Outfit" },
];
const nearestZoom = (z: number) => ZOOMS.reduce((a, b) => (Math.abs(Number(b.value) - z) < Math.abs(Number(a.value) - z) ? b : a)).value;

/** Edit one runway look: photo, words, order, visibility and the numbered pins customers tap to shop. */
export function LookEditor({ look, products, isNew }: { look: LookValues; products: { value: string; label: string }[]; isNew?: boolean }) {
  const [title, setTitle] = useState(look.title);
  const [subtitle, setSubtitle] = useState(look.subtitle);
  const [modelAlt, setModelAlt] = useState(look.modelAlt);
  const [sortOrder, setSortOrder] = useState(String(look.sortOrder));
  const [isActive, setActive] = useState(look.isActive);
  const [photo, setPhoto] = useState<File | null>(null);
  const [pins, setPins] = useState<Pin[]>(look.pins);
  const [placing, setPlacing] = useState<number | null>(null);
  const [state, setState] = useState<LookFormState>(isNew ? { ok: "Look added. Now place the pins on the pieces the model wears." } : {});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();

  const setPin = (i: number, patch: Partial<Pin>) => setPins((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const addPin = () => {
    setPins((ps) => [...ps, { label: "", productId: null, x: 0.5, y: 0.5, zoom: 0.32 }]);
    setPlacing(pins.length);
  };

  const onStageClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (placing === null) return;
    const r = e.currentTarget.getBoundingClientRect();
    const round = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
    setPin(placing, { x: round((e.clientX - r.left) / r.width), y: round((e.clientY - r.top) / r.height) });
    setPlacing(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.set("title", title);
    fd.set("subtitle", subtitle);
    fd.set("modelAlt", modelAlt);
    fd.set("sortOrder", sortOrder);
    if (isActive) fd.set("isActive", "on");
    if (photo) fd.set("photo", photo);
    fd.set("pins", JSON.stringify(pins));
    start(async () => setState(await saveLook(look.id ?? null, fd)));
  };

  return (
    <form onSubmit={submit} noValidate>
      <Grid columns={{ minWidth: 300, max: 2 }} gap={5}>
        <Card padding={4}>
          <VStack gap={3}>
            <Heading level={2}>Photo and pins</Heading>
            {look.photoUrl ? (
              <button
                type="button"
                onClick={onStageClick}
                aria-label={placing === null ? "Model photo" : `Place pin ${placing + 1} here`}
                className={`relative mx-auto block aspect-[1/2] w-full max-w-80 overflow-hidden rounded-xl bg-black ${placing === null ? "cursor-default" : "cursor-crosshair ring-2 ring-gold"}`}
              >
                <Image src={look.photoUrl} alt={modelAlt || title} fill unoptimized sizes="320px" className="pointer-events-none object-contain" />
                {pins.map((p, i) => {
                  const w = p.zoom;
                  const h = p.zoom / 2;
                  const left = Math.min(Math.max(p.x - w / 2, 0), 1 - w);
                  const top = Math.min(Math.max(p.y - h / 2, 0), 1 - h);
                  return (
                    <span key={i} className="pointer-events-none">
                      {placing === i || placing === null ? (
                        <span
                          aria-hidden
                          className="absolute border border-dashed border-gold/70"
                          style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}
                        />
                      ) : null}
                      <span
                        aria-hidden
                        className={`absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-sm font-bold text-black ring-2 ${placing === i ? "bg-ivory ring-gold" : "bg-gold ring-black"}`}
                        style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                      >
                        {i + 1}
                      </span>
                    </span>
                  );
                })}
              </button>
            ) : (
              <Text color="secondary">Add the photo and save. Then you can place the pins on it.</Text>
            )}
            <Text type="supporting" color="secondary">
              {placing === null
                ? "Use the target button on a pin, then click the photo where it should sit. The dashed box is the close-up customers see."
                : `Click the photo where pin ${placing + 1} should sit.`}
            </Text>
            <FileInput
              label={look.photoUrl ? "Replace the photo" : "Model photo"}
              description="Full-length PNG or WebP with the background removed, like the launch photos (1500 × 2000 works well). Up to 12 MB."
              accept="image/png,image/webp"
              maxSize={12 * 1024 * 1024}
              isRequired={!look.photoUrl}
              value={photo}
              onChange={(f) => setPhoto(Array.isArray(f) ? (f[0] ?? null) : f)}
            />
          </VStack>
        </Card>

        <VStack gap={5}>
          <Card padding={4}>
            <VStack gap={3}>
              <Heading level={2}>Details</Heading>
              <TextInput label="Name" isRequired value={title} onChange={setTitle} width="100%" description="Shown under the runway, e.g. Luxury Gown" />
              <TextInput label="Subtitle" isOptional value={subtitle} onChange={setSubtitle} width="100%" />
              <TextArea label="Photo description" isOptional description="Read out by screen readers. Describe the model and outfit." rows={2} value={modelAlt} onChange={setModelAlt} />
              <HStack gap={4} vAlign="end" wrap="wrap">
                <TextInput label="Order" description="Lower numbers walk first" inputMode="numeric" value={sortOrder} onChange={(v) => setSortOrder(v.replace(/[^\d-]/g, ""))} width={160} />
                <CheckboxInput label="Show on the runway" value={isActive} onChange={setActive} />
              </HStack>
            </VStack>
          </Card>

          <Card padding={4}>
            <VStack gap={4}>
              <HStack gap={2} hAlign="between" vAlign="center">
                <Heading level={2}>Pins</Heading>
                <Button label="Add a pin" icon={<Icon icon={Plus} />} size="sm" onClick={addPin} isDisabled={!look.photoUrl || pins.length >= 12} />
              </HStack>
              {pins.length === 0 && <Text color="secondary">No pins yet. Add one for each piece the model wears.</Text>}
              {pins.map((p, i) => (
                <Card key={i} variant="muted" padding={3}>
                  <VStack gap={3}>
                    <HStack gap={2} hAlign="between" vAlign="center">
                      <Text weight="semibold">Pin {i + 1}</Text>
                      <HStack gap={1}>
                        <IconButton
                          label={placing === i ? `Placing pin ${i + 1}: click the photo` : `Move pin ${i + 1} on the photo`}
                          tooltip="Place on the photo"
                          variant={placing === i ? "primary" : "ghost"}
                          size="sm"
                          icon={<Icon icon={Crosshair} />}
                          onClick={() => setPlacing(placing === i ? null : i)}
                        />
                        <IconButton
                          label={`Remove pin ${i + 1}`}
                          tooltip="Remove"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Trash2} />}
                          onClick={() => {
                            setPins((ps) => ps.filter((_, j) => j !== i));
                            setPlacing(null);
                          }}
                        />
                      </HStack>
                    </HStack>
                    <Selector
                      label="Product"
                      hasSearch
                      options={[{ value: NO_PRODUCT, label: "Not in the shop (customers ask on WhatsApp)" }, ...products]}
                      value={p.productId ?? NO_PRODUCT}
                      onChange={(v) => {
                        const id = v && v !== NO_PRODUCT ? v : null;
                        const name = products.find((o) => o.value === id)?.label;
                        setPin(i, { productId: id, label: name && (!p.label || products.some((o) => o.label === p.label)) ? name : p.label });
                      }}
                      width="100%"
                    />
                    <TextInput label="Name on the pin" isRequired value={p.label} onChange={(v) => setPin(i, { label: v })} width="100%" />
                    <VStack gap={1}>
                      <Text type="label">Close-up size</Text>
                      <SegmentedControl label={`Close-up size for pin ${i + 1}`} size="sm" value={nearestZoom(p.zoom)} onChange={(v) => setPin(i, { zoom: Number(v) })}>
                        {ZOOMS.map((z) => (
                          <SegmentedControlItem key={z.value} value={z.value} label={z.label} />
                        ))}
                      </SegmentedControl>
                    </VStack>
                  </VStack>
                </Card>
              ))}
            </VStack>
          </Card>

          {state.error && <Banner status="error" title={state.error} />}
          {state.ok && <Banner status="success" title={state.ok} />}
          <HStack gap={2} wrap="wrap">
            <Button type="submit" label={look.id ? "Save look" : "Add look"} variant="primary" isLoading={pending} />
            {look.id && <Button href="/#lookbook" label="View the runway" variant="secondary" target="_blank" />}
          </HStack>

          {look.id && (
            <VStack gap={2}>
              {confirmDelete ? (
                <Banner
                  status="warning"
                  title="Delete this look for good?"
                  description="The photo and its pins are removed from the runway. This can't be undone. To take it off the runway for now, untick Show on the runway instead."
                />
              ) : null}
              <HStack gap={2}>
                {confirmDelete ? (
                  <>
                    <Button label="Delete for good" variant="destructive" size="sm" onClick={() => start(() => deleteLook(look.id!))} isLoading={pending} />
                    <Button label="Keep it" variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} />
                  </>
                ) : (
                  <Button label="Delete look" variant="ghost" size="sm" icon={<Icon icon={Trash2} />} onClick={() => setConfirmDelete(true)} />
                )}
              </HStack>
            </VStack>
          )}
        </VStack>
      </Grid>
    </form>
  );
}
