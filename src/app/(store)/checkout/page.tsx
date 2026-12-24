import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { availablePaymentMethods } from "@/lib/payments";
import { transferAccount } from "@/lib/payments/moniepoint";
import { Heading } from "@astryxdesign/core/Heading";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";
import { Eyebrow } from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

async function CheckoutLoader({ searchParams }: { searchParams: PageProps<"/checkout">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const address = user
    ? await db.address.findFirst({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] })
    : null;
  const note = typeof sp.note === "string" ? sp.note.slice(0, 300) : "";
  return (
    <CheckoutForm
      methods={availablePaymentMethods()}
      transferBank={transferAccount().bank}
      signedIn={Boolean(user)}
      initial={{
        email: user?.email ?? "",
        customerName: address?.fullName ?? user?.name ?? "",
        phone: address?.phone ?? user?.phone ?? "",
        addressLine: address?.line1 ?? "",
        city: address?.city ?? "",
        state: address?.state ?? "",
        notes: note,
      }}
    />
  );
}

export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <section className="container-x py-10 md:py-14">
      <VStack gap={2} className="mb-8">
        <Eyebrow>Secure checkout</Eyebrow>
        <Heading level={1} className="font-display text-5xl">Checkout</Heading>
      </VStack>
      <DeviceZone>
        <Suspense fallback={<Skeleton height={384} radius={4} />}>
          <CheckoutLoader searchParams={searchParams} />
        </Suspense>
      </DeviceZone>
    </section>
  );
}
