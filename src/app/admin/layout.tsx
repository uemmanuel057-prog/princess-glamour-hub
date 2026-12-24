import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "./nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };

async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <VStack gap={6}>{children}</VStack>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      contentPadding={6}
      sideNav={
        <Suspense fallback={null}>
          <AdminNav />
        </Suspense>
      }
    >
      <Suspense fallback={<Skeleton height={256} />}>
        <Gate>{children}</Gate>
      </Suspense>
    </AppShell>
  );
}
