import { notFound } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { lookPhotoUrl } from "@/lib/looks";
import { AdminTitle } from "../../ui";
import { LookEditor } from "../look-editor";
import { productOptions } from "../products";

export default async function EditLook({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await connection();
  await requireAdmin();
  const { id } = await params;
  const look = await db.look.findUnique({
    where: { id },
    select: { id: true, title: true, subtitle: true, modelAlt: true, sortOrder: true, isActive: true, updatedAt: true, pins: { orderBy: { n: "asc" } } },
  });
  if (!look) notFound();
  return (
    <>
      <AdminTitle title={look.title} back={{ href: "/admin/lookbook", label: "Lookbook" }} />
      <LookEditor
        key={look.updatedAt.getTime()}
        products={await productOptions()}
        isNew={(await searchParams).created === "1"}
        look={{
          ...look,
          photoUrl: lookPhotoUrl(look),
          pins: look.pins.map((p) => ({ label: p.label, productId: p.productId, x: p.x, y: p.y, zoom: p.cropW })),
        }}
      />
    </>
  );
}
