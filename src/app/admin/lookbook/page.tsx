import Image from "next/image";
import { connection } from "next/server";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { lookPhotoUrl } from "@/lib/looks";
import { AdminTitle, Panel } from "../ui";

export default async function Lookbook() {
  await connection();
  await requireAdmin();
  const looks = await db.look.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, title: true, subtitle: true, sortOrder: true, isActive: true, updatedAt: true, _count: { select: { pins: true } } },
  });
  return (
    <>
      <VStack gap={2}>
        <AdminTitle title="Lookbook" action={<Button href="/admin/lookbook/new" label="Add a look" variant="primary" />} />
        <Text color="secondary">The models on the homepage runway, in this order. Open a look to change its photo, name or the numbered pins customers tap to shop each piece.</Text>
      </VStack>
      <Panel title={`${looks.length} looks`} link={{ href: "/#lookbook", label: "View the runway" }}>
        {looks.length === 0 ? (
          <EmptyState title="No looks yet" description="Add a model photo to put the first look on the runway." actions={<Button href="/admin/lookbook/new" label="Add a look" variant="primary" />} />
        ) : (
          <List hasDividers edge="flush">
            {looks.map((l, i) => (
              <ListItem
                key={l.id}
                href={`/admin/lookbook/${l.id}`}
                label={`${String(i + 1).padStart(2, "0")} · ${l.title}`}
                description={`${l.subtitle ? `${l.subtitle} · ` : ""}${l._count.pins} pins · order ${l.sortOrder}`}
                startContent={<Image src={lookPhotoUrl(l)} alt="" width={32} height={64} unoptimized className="rounded bg-black object-contain" />}
                endContent={l.isActive ? <Badge variant="success" label="On the runway" /> : <Badge variant="neutral" label="Hidden" />}
              />
            ))}
          </List>
        )}
      </Panel>
    </>
  );
}
