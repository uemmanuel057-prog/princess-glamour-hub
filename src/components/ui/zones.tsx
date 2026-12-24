"use client";

import { Theme } from "@astryxdesign/core/theme";
import { defaultThemeSlug, themes } from "@/astryx-themes";

/** The store's black-and-gold frame: Astryx parts inside it always use the dark palette. */
export function DarkZone({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      {children}
    </Theme>
  );
}

/** Panels inside the dark frame (forms, receipts) that follow the phone or PC light/dark setting. */
export function DeviceZone({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="system">
      {children}
    </Theme>
  );
}
