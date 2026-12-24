import { connection } from "next/server";
import { getLooks } from "@/lib/looks";
import { DarkZone } from "./dark-zone";
import { RunwaySection, type RunwayMode } from "./runway-section";

/** Server wrapper: reads the active looks from the DB, joins live products, renders the runway. */
export async function Lookbook({ mode = "ring" }: { mode?: RunwayMode }) {
  await connection();
  const looks = await getLooks();
  return (
    <DarkZone>
      <RunwaySection looks={looks} mode={mode} />
    </DarkZone>
  );
}

/** Same footprint as the ring stage, shown while the looks load. */
export function LookbookSkeleton() {
  return <div aria-hidden className="mx-auto h-[min(620px,78svh)] w-full animate-pulse rounded-3xl bg-white/[.03]" />;
}
