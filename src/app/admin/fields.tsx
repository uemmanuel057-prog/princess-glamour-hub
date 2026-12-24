"use client";

/**
 * Astryx form fields for the admin's server-action forms. Each keeps its own value
 * and posts under `name`, so the existing actions read FormData unchanged.
 */
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

type Common = { name: string; label: string; isLabelHidden?: boolean; description?: string; isRequired?: boolean; width?: number | string };

export function Field({
  defaultValue = "",
  type = "text",
  placeholder,
  inputMode,
  ...c
}: Common & { defaultValue?: string | number | null; type?: "text" | "email" | "tel" | "url" | "search"; placeholder?: string; inputMode?: "numeric" | "decimal" | "text" }) {
  const [value, setValue] = useState(defaultValue == null ? "" : String(defaultValue));
  return (
    <TextInput
      htmlName={c.name}
      label={c.label}
      isLabelHidden={c.isLabelHidden}
      description={c.description}
      isRequired={c.isRequired}
      width={c.width ?? "100%"}
      type={type}
      inputMode={inputMode}
      placeholder={placeholder}
      value={value}
      onChange={setValue}
    />
  );
}

export function AreaField({ defaultValue = "", rows = 3, ...c }: Common & { defaultValue?: string | null; rows?: number }) {
  const [value, setValue] = useState(defaultValue ?? "");
  return <TextArea htmlName={c.name} label={c.label} description={c.description} isRequired={c.isRequired} rows={rows} value={value} onChange={setValue} />;
}

export function SelectField({ defaultValue, options, placeholder, ...c }: Common & { defaultValue?: string; options: { value: string; label: string }[]; placeholder?: string }) {
  const [value, setValue] = useState<string | undefined>(defaultValue || undefined);
  return (
    <Selector
      htmlName={c.name}
      label={c.label}
      isLabelHidden={c.isLabelHidden}
      isRequired={c.isRequired}
      width={c.width ?? "100%"}
      placeholder={placeholder}
      options={options}
      value={value}
      onChange={(v) => setValue(v ?? undefined)}
    />
  );
}

export function DateField({ defaultValue, ...c }: Common & { defaultValue?: string }) {
  const [value, setValue] = useState<string | undefined>(defaultValue || undefined);
  return (
    <>
      <DateInput label={c.label} isRequired={c.isRequired} format="date" value={value as never} onChange={(v) => setValue(v)} />
      <input type="hidden" name={c.name} value={value ?? ""} />
    </>
  );
}

export function CheckField({ name, label, defaultChecked = false }: { name: string; label: string; defaultChecked?: boolean }) {
  const [checked, setChecked] = useState(defaultChecked);
  return <CheckboxInput htmlName={name} label={label} value={checked} onChange={setChecked} />;
}

/** Submit button that shows a spinner while its form's server action runs. */
export function Submit({ label, text, variant = "primary", size = "md" }: { label: string; text?: string; variant?: "primary" | "secondary" | "destructive" | "ghost"; size?: "sm" | "md" }) {
  const { pending } = useFormStatus();
  // `label` is the accessible name; `text`, when given, is the shorter visible wording.
  return (
    <Button type="submit" label={label} variant={variant} size={size} isLoading={pending}>
      {text}
    </Button>
  );
}
