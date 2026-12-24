import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DeviceZone } from "@/components/ui/zones";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <section className="container-x grid place-items-center py-16">
      <DeviceZone>
        <Card padding={8} width="100%" maxWidth={448}>
          <VStack gap={6}>
            <VStack gap={2}>
              <Text type="label" className="eyebrow !text-gold-deep">Join the glam</Text>
              <Heading level={1} className="font-display text-4xl">Create your account</Heading>
              <Text as="p" color="secondary">Save addresses, track orders, reorder favourites and keep your bag on every device.</Text>
            </VStack>
            <Suspense>
              <AuthForm mode="register" />
            </Suspense>
          </VStack>
        </Card>
      </DeviceZone>
    </section>
  );
}
