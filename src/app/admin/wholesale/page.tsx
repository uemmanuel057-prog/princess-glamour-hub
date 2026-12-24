import { connection } from "next/server";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { whatsappLink } from "@/lib/whatsapp";
import { toggleInquiry } from "../actions";
import { AdminTitle, Panel } from "../ui";
import { Submit } from "../fields";

export default async function WholesaleInquiries() {
  await connection();
  await requireAdmin();
  const list = await db.wholesaleInquiry.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <>
      <AdminTitle title="Reseller enquiries" />
      <Panel>
        {list.length === 0 ? (
          <EmptyState title="No enquiries yet" description="Reseller sign-ups from the Wholesale page show up here." />
        ) : (
          <List hasDividers>
            {list.map((i) => (
              <ListItem
                key={i.id}
                align="start"
                label={
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Text weight="semibold">{i.name}</Text>
                    {i.businessName && <Text color="secondary">· {i.businessName}</Text>}
                    <Badge variant={i.handled ? "neutral" : "warning"} label={i.handled ? "Handled" : "New"} />
                  </HStack>
                }
                description={
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">{[i.location, i.phone, i.email].filter(Boolean).join(" · ")}</Text>
                    <Text type="supporting">Interested in: {i.interests}{i.budget && ` · Budget: ${i.budget}`}</Text>
                    {i.message && <Text type="supporting" color="secondary">{i.message}</Text>}
                    <Text type="supporting" color="secondary">{i.createdAt.toLocaleString("en-NG")}</Text>
                  </VStack>
                }
                endContent={
                  <HStack gap={2} wrap="wrap" hAlign="end">
                    <Button
                      href={whatsappLink(`Hello ${i.name.split(" ")[0]}! Thanks for your reseller enquiry with Princess Glamour Hub.`, i.phone.replace(/\D/g, "").replace(/^0/, "234"))}
                      target="_blank"
                      rel="noopener noreferrer"
                      label="WhatsApp"
                      size="sm"
                    />
                    <form action={toggleInquiry.bind(null, i.id)}>
                      <Submit label={i.handled ? `Reopen enquiry from ${i.name}` : `Mark enquiry from ${i.name} handled`} text={i.handled ? "Reopen" : "Mark handled"} variant="secondary" size="sm" />
                    </form>
                  </HStack>
                }
              />
            ))}
          </List>
        )}
      </Panel>
    </>
  );
}
