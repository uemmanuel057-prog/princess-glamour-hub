import { Banner } from "@astryxdesign/core/Banner";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { requireAdmin } from "@/lib/auth";
import { naira } from "@/lib/money";
import { EXPENSE_CATEGORIES, PERIODS, financeReport, lagosDay, resolveRange } from "@/lib/finance";
import { deleteExpense } from "../actions";
import { AdminTitle, Panel, Row, StatTile } from "../ui";
import { DateField, Submit } from "../fields";
import { FilterSelect } from "../nav";
import { ExpenseForm } from "./expense-form";
import { SalesChart } from "../sales-chart";

export const metadata = { title: "Finances" };

const METHOD_LABEL: Record<string, string> = {
  PAYSTACK: "Paystack (card / bank)",
  MONIEPOINT: "Moniepoint gateway",
  MONIEPOINT_TRANSFER: "Bank transfer",
};

export default async function Finances({ searchParams }: PageProps<"/admin/finances">) {
  await requireAdmin();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const range = resolveRange({ period: one(sp.period), from: one(sp.from), to: one(sp.to) });
  const r = await financeReport(range);
  const t = r.totals;
  const qs = range.key === "custom" ? `from=${one(sp.from)}&to=${one(sp.to)}` : `period=${range.key}`;
  const lastDay = lagosDay(new Date(range.to.getTime() - 1));
  const methodTotal = Math.max(1, r.byMethod.reduce((n, m) => n + m.amount, 0));

  return (
    <>
      <AdminTitle title="Finances" action={<Button href={`/api/admin/finances/export?${qs}`} label="Download CSV" />} />

      {/* Period filters: one row above everything they control. */}
      <HStack gap={3} vAlign="end" wrap="wrap">
        <FilterSelect
          param="period"
          label="Period"
          value={range.key === "custom" ? "custom" : range.key}
          drop={["from", "to"]}
          options={[...PERIODS.map((p) => ({ value: p.key, label: p.label })), ...(range.key === "custom" ? [{ value: "custom", label: range.label }] : [])]}
        />
        <form>
          <HStack gap={2} vAlign="end" wrap="wrap">
            <DateField name="from" label="From" defaultValue={range.key === "custom" ? one(sp.from) : lagosDay(range.from)} />
            <DateField name="to" label="To" defaultValue={range.key === "custom" ? one(sp.to) : lastDay} />
            <Submit label="Apply dates" variant="secondary" />
          </HStack>
        </form>
      </HStack>

      <Grid columns={{ minWidth: 200, max: 4 }} gap={3}>
        <StatTile label="Sales (paid)" value={naira(t.grossSales)} sub={`${t.orders} orders · ${t.unitsSold} items`} />
        <StatTile label="Average order" value={naira(t.avgOrder)} sub={`${t.resellerOrders} reseller orders`} />
        <StatTile
          label="Gross profit"
          value={naira(t.grossProfit)}
          sub={t.linesWithoutCost ? `${t.linesWithoutCost} sold lines have no cost price` : "Product sales − cost of goods"}
          tone={t.linesWithoutCost > 0 ? { variant: "warning", label: "Estimate" } : undefined}
        />
        <StatTile label="Net profit" value={naira(t.netProfit)} sub="Sales − cost of goods − expenses" tone={t.netProfit < 0 ? { variant: "error", label: "Loss" } : undefined} />
        <StatTile label="Expenses" value={naira(t.expenseTotal)} sub={`${r.expenses.length} entries`} />
        <StatTile label="Delivery fees collected" value={naira(t.deliveryFees)} sub="Included in sales" />
        <StatTile label="Discounts given" value={naira(t.discounts)} sub="Promo codes" />
        <StatTile label="Awaiting payment" value={naira(t.pendingValue)} sub={`${t.pendingOrders} orders placed, not paid`} />
      </Grid>

      <Panel title={`Sales ${r.byMonth ? "by month" : "by day"}`} description={range.label}>
        <SalesChart series={r.series} byMonth={r.byMonth} />
      </Panel>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <Panel title="Profit breakdown">
          <VStack gap={2}>
            <Row label="Product sales (after discounts)" value={naira(t.productSales)} />
            <Row label="+ Delivery fees collected" value={naira(t.deliveryFees)} />
            <Divider />
            <Row label="= Total sales" value={naira(t.grossSales)} isStrong />
            <Row label="− Cost of goods sold" value={naira(-t.cogs)} />
            <Row label="− Expenses" value={naira(-t.expenseTotal)} />
            <Divider />
            <Row label="= Net profit" value={naira(t.netProfit)} isStrong />
          </VStack>
          {t.refundOrders > 0 && (
            <Banner
              status="warning"
              title={`${naira(t.refundsOwed)} to refund`}
              description={`${t.refundOrders} paid order${t.refundOrders === 1 ? " was" : "s were"} cancelled (not counted above).`}
            />
          )}
          {t.linesWithoutCost > 0 && (
            <Text type="supporting" color="secondary">Add a cost price to each product (Products → edit) so profit is exact. Items sold without one count as ₦0 cost.</Text>
          )}
        </Panel>

        <Panel title="By payment method">
          {r.byMethod.length === 0 ? (
            <Text color="secondary">No payments in this period.</Text>
          ) : (
            <List hasDividers density="compact">
              {r.byMethod.map((m) => (
                <ListItem
                  key={m.key}
                  label={METHOD_LABEL[m.key] ?? m.key}
                  description={`${m.orders} order${m.orders === 1 ? "" : "s"} · ${Math.round((m.amount / methodTotal) * 100)}% of takings`}
                  endContent={<Text weight="semibold" hasTabularNumbers>{naira(m.amount)}</Text>}
                />
              ))}
            </List>
          )}
          <Text weight="semibold">Top states</Text>
          {r.byState.length === 0 ? (
            <Text color="secondary">—</Text>
          ) : (
            <List hasDividers density="compact">
              {r.byState.map((s) => (
                <ListItem key={s.key} label={s.key} description={`${s.orders} order${s.orders === 1 ? "" : "s"}`} endContent={<Text hasTabularNumbers>{naira(s.amount)}</Text>} />
              ))}
            </List>
          )}
        </Panel>
      </Grid>

      <Panel title="Best-selling products">
        <Table density="compact">
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>Units</TableHeaderCell>
              <TableHeaderCell>Revenue</TableHeaderCell>
              <TableHeaderCell>Cost</TableHeaderCell>
              <TableHeaderCell>Profit</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {r.topProducts.map((p) => (
              <TableRow key={p.name}>
                <TableCell>{p.name}</TableCell>
                <TableCell><Text hasTabularNumbers>{p.units}</Text></TableCell>
                <TableCell><Text hasTabularNumbers>{naira(p.revenue)}</Text></TableCell>
                <TableCell>{p.costKnown ? <Text hasTabularNumbers>{naira(p.cost)}</Text> : <Badge variant="warning" label="Not set" />}</TableCell>
                <TableCell><Text hasTabularNumbers>{p.costKnown ? naira(p.revenue - p.cost) : "—"}</Text></TableCell>
              </TableRow>
            ))}
            {r.topProducts.length === 0 && <TableRow><TableCell colSpan={5}><Text color="secondary">No sales yet.</Text></TableCell></TableRow>}
          </TableBody>
        </Table>
      </Panel>

      <Grid columns={{ minWidth: 320, max: 2 }} gap={6}>
        <Panel title="Expenses">
          <ExpenseForm categories={EXPENSE_CATEGORIES} today={lagosDay(new Date())} />
          {r.expenseByCategory.length > 0 && (
            <HStack gap={2} wrap="wrap">
              {r.expenseByCategory.map((e) => <Badge key={e.category} label={`${e.category}: ${naira(e.amount)}`} />)}
            </HStack>
          )}
          <Table density="compact">
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell>Note</TableHeaderCell>
                <TableHeaderCell>Amount</TableHeaderCell>
                <TableHeaderCell>{""}</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {r.expenses.map((e) => (
                <TableRow key={e.id}>
                  <TableCell><Text textWrap="nowrap">{e.date.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</Text></TableCell>
                  <TableCell>{e.category}</TableCell>
                  <TableCell>
                    <VStack gap={0}>
                      <Text color="secondary">{e.note ?? "—"}</Text>
                      {e.byName && <Text type="supporting" color="secondary">by {e.byName}</Text>}
                    </VStack>
                  </TableCell>
                  <TableCell><Text hasTabularNumbers>{naira(e.amount)}</Text></TableCell>
                  <TableCell>
                    <form action={deleteExpense.bind(null, e.id)}>
                      <Submit label={`Delete expense ${e.category} ${naira(e.amount)}`} text="Delete" variant="ghost" size="sm" />
                    </form>
                  </TableCell>
                </TableRow>
              ))}
              {r.expenses.length === 0 && <TableRow><TableCell colSpan={5}><Text color="secondary">No expenses recorded in this period.</Text></TableCell></TableRow>}
            </TableBody>
          </Table>
        </Panel>

        <Panel title="Stock on hand" link={{ href: "/admin/inventory", label: "Manage stock" }}>
          <VStack gap={2}>
            <Row label="Units in stock" value={r.stock.units} />
            <Row label="Value at selling price" value={naira(r.stock.retail)} />
            <Row label="Value at cost" value={naira(r.stock.cost)} />
          </VStack>
          {r.stock.unitsWithoutCost > 0 && <Text type="supporting" color="secondary">{r.stock.unitsWithoutCost} units have no cost price yet.</Text>}
        </Panel>
      </Grid>
    </>
  );
}
