import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { naira } from "@/lib/money";

const fmt = (key: string, byMonth: boolean) =>
  new Date(`${key}${byMonth ? "-01" : ""}T12:00:00Z`).toLocaleDateString("en-NG", byMonth ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" });

/**
 * Single-series bar chart of paid sales: one hue (primary text colour), gold on hover/focus,
 * a tooltip per bar. The plot area is hand-drawn (bars need exact geometry); labels use Astryx Text.
 */
export function SalesChart({ series, byMonth, height = "h-50" }: { series: { key: string; sales: number; orders: number }[]; byMonth: boolean; height?: string }) {
  if (!series.some((s) => s.sales > 0)) return <EmptyState title="No paid orders in this period yet" isCompact />;
  const max = Math.max(1, ...series.map((s) => s.sales));
  return (
    <HStack gap={3}>
      <VStack gap={0} justify="between" hAlign="end" className={height}>
        <Text type="supporting" color="secondary" hasTabularNumbers>{naira(max)}</Text>
        <Text type="supporting" color="secondary" hasTabularNumbers>{naira(Math.round(max / 2))}</Text>
        <Text type="supporting" color="secondary" hasTabularNumbers>₦0</Text>
      </VStack>
      <VStack gap={2} className="relative min-w-0 flex-1">
        <div className={`pointer-events-none absolute inset-x-0 top-0 ${height} flex flex-col justify-between`} aria-hidden>
          <div className="border-t border-dashed border-fg/10" />
          <div className="border-t border-dashed border-fg/10" />
          <div />
        </div>
        <div className={`flex ${height} items-end gap-[2px] border-b border-fg/20`}>
          {series.map((s) => (
            <div key={s.key} tabIndex={0} className="group relative flex h-full min-w-0 flex-1 items-end outline-none" aria-label={`${fmt(s.key, byMonth)}: ${naira(s.sales)}, ${s.orders} orders`}>
              <div
                className="w-full rounded-t-[4px] bg-fg transition group-hover:bg-gold-deep group-focus:bg-gold-deep"
                style={{ height: s.sales ? `${Math.max(2, (s.sales / max) * 100)}%` : 0 }}
              />
              <VStack gap={0} className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-black px-3 py-2 text-ivory shadow-lg group-hover:flex group-focus:flex">
                <Text type="supporting" weight="medium" color="inherit">{fmt(s.key, byMonth)}</Text>
                <Text type="supporting" color="inherit" hasTabularNumbers>{naira(s.sales)} · {s.orders} order{s.orders === 1 ? "" : "s"}</Text>
              </VStack>
            </div>
          ))}
        </div>
        <HStack gap={2} hAlign="between">
          <Text type="supporting" color="secondary">{fmt(series[0].key, byMonth)}</Text>
          {series.length > 2 && <Text type="supporting" color="secondary">{fmt(series[Math.floor(series.length / 2)].key, byMonth)}</Text>}
          <Text type="supporting" color="secondary">{fmt(series[series.length - 1].key, byMonth)}</Text>
        </HStack>
      </VStack>
    </HStack>
  );
}
