import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "../../ui";
import { LookEditor } from "../look-editor";
import { productOptions } from "../products";

export default async function NewLook() {
  await connection();
  await requireAdmin();
  const last = await db.look.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  return (
    <>
      <AdminTitle title="New look" back={{ href: "/admin/lookbook", label: "Lookbook" }} />
      <LookEditor products={await productOptions()} look={{ title: "", subtitle: "", modelAlt: "", sortOrder: (last?.sortOrder ?? 0) + 10, isActive: true, pins: [] }} />
    </>
  );
}
