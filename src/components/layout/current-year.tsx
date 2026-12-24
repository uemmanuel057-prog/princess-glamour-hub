"use client";

import { useEffect, useState } from "react";

/** Year read in the browser, so the prerendered footer never goes stale. */
export function CurrentYear() {
  const [year, setYear] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the clock after hydration is the point
  useEffect(() => setYear(new Date().getFullYear()), []);
  return <span>{year ?? ""}</span>;
}
