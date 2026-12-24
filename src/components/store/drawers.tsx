"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart, MessageCircle, Minus, Plus, ShoppingBag } from "lucide-react";
import { useStore } from "./store-provider";
import { naira } from "@/lib/money";
import { site } from "@/lib/site";
import { cartWhatsAppMessage, whatsappLink } from "@/lib/whatsapp";

/** Small product photo for drawer rows: a fixed 64×80 frame. */
function RowPhoto({ src, alt }: { src: string | null; alt: string }) {
  return (
    <span className="relative block h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-black">
      {src ? (
        <Image src={src} alt={alt} fill sizes="64px" className="object-cover" />
      ) : (
        <Image src="/brand/logo-icon.png" alt="" fill sizes="64px" className="object-contain p-3" />
      )}
    </span>
  );
}

export function CartDrawer() {
  const { drawer, openDrawer, cart, cartSubtotal, setQuantity, removeFromCart } = useStore();
  const [notes, setNotes] = useState("");
  const close = () => openDrawer(null);
  const count = cart.reduce((n, l) => n + l.quantity, 0);

  const waText = cartWhatsAppMessage(
    cart.map((l) => ({ name: l.name, variant: l.variantLabel, unitPrice: l.unitPrice, quantity: l.quantity, url: `${site.url}/product/${l.slug}` })),
    { subtotal: cartSubtotal, notes },
  );

  return (
    <Drawer isOpen={drawer === "cart"} onOpenChange={(o) => !o && close()} label="Your bag" width={440} experimental={{ isFullWidthOnMobile: true }}>
      <Layout
        header={<DrawerHeader title="Your bag" subtitle={count === 1 ? "1 item" : `${count} items`} onOpenChange={(o) => !o && close()} />}
        content={
          <LayoutContent>
            {cart.length === 0 ? (
              <EmptyState
                icon={<Icon icon={ShoppingBag} size="lg" />}
                title="Your bag is empty"
                description="Everything you add shows up here."
                actions={<Button label="Start shopping" variant="primary" href="/shop" onClick={close} />}
              />
            ) : (
              <List hasDividers edge="flush">
                {cart.map((l) => (
                  <ListItem
                    key={l.variantId}
                    align="start"
                    startContent={<RowPhoto src={l.image} alt={l.name} />}
                    label={<Link href={`/product/${l.slug}`} onClick={close}>{l.name}</Link>}
                    description={
                      <VStack gap={2}>
                        <Text type="supporting" color="secondary">
                          {[l.variantLabel, naira(l.unitPrice)].filter(Boolean).join(" · ")}
                        </Text>
                        <HStack gap={2} vAlign="center">
                          <IconButton size="sm" label={`Fewer ${l.name}`} icon={<Icon icon={Minus} />} onClick={() => setQuantity(l.variantId, l.quantity - 1)} />
                          <Text hasTabularNumbers weight="medium">{l.quantity}</Text>
                          <IconButton
                            size="sm"
                            label={`More ${l.name}`}
                            icon={<Icon icon={Plus} />}
                            isDisabled={l.quantity >= l.maxStock}
                            onClick={() => setQuantity(l.variantId, l.quantity + 1)}
                          />
                          <Button size="sm" variant="ghost" label={`Remove ${l.name}`} onClick={() => removeFromCart(l.variantId)}>
                            Remove
                          </Button>
                        </HStack>
                      </VStack>
                    }
                  />
                ))}
              </List>
            )}
          </LayoutContent>
        }
        footer={
          cart.length > 0 ? (
            <LayoutFooter hasDivider>
              <VStack gap={3}>
                <TextArea
                  label="Order note"
                  isOptional
                  value={notes}
                  onChange={(v) => setNotes(v.slice(0, 300))}
                  placeholder="Gift wrap, delivery time, styling questions…"
                />
                <HStack hAlign="between" vAlign="center">
                  <Text type="large">Subtotal</Text>
                  <Text type="large" weight="semibold" hasTabularNumbers>{naira(cartSubtotal)}</Text>
                </HStack>
                <Text type="supporting" color="secondary">Delivery fee and promo codes are applied at checkout.</Text>
                <Button
                  label="Checkout securely"
                  variant="primary"
                  size="lg"
                  width="100%"
                  href={`/checkout${notes ? `?note=${encodeURIComponent(notes)}` : ""}`}
                  onClick={close}
                />
                <Button
                  label="Order this bag on WhatsApp"
                  size="lg"
                  width="100%"
                  icon={<Icon icon={MessageCircle} />}
                  href={whatsappLink(waText)}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              </VStack>
            </LayoutFooter>
          ) : undefined
        }
      />
    </Drawer>
  );
}

export function WishlistDrawer() {
  const { drawer, openDrawer, wishlist, toggleWish } = useStore();
  const close = () => openDrawer(null);
  return (
    <Drawer isOpen={drawer === "wishlist"} onOpenChange={(o) => !o && close()} label="Wishlist" width={440} experimental={{ isFullWidthOnMobile: true }}>
      <Layout
        header={<DrawerHeader title="Wishlist" subtitle={wishlist.length === 1 ? "1 saved piece" : `${wishlist.length} saved pieces`} onOpenChange={(o) => !o && close()} />}
        content={
          <LayoutContent>
            {wishlist.length === 0 ? (
              <EmptyState
                icon={<Icon icon={Heart} size="lg" />}
                title="Nothing saved yet"
                description="Tap the heart on anything you love to save it here."
                actions={<Button label="Browse the collection" variant="primary" href="/shop" onClick={close} />}
              />
            ) : (
              <List hasDividers edge="flush">
                {wishlist.map((w) => (
                  <ListItem
                    key={w.productId}
                    align="start"
                    startContent={<RowPhoto src={w.image} alt={w.name} />}
                    label={<Link href={`/product/${w.slug}`} onClick={close}>{w.name}</Link>}
                    description={
                      <VStack gap={2}>
                        <Text type="supporting" color="secondary">{naira(w.price)}</Text>
                        <HStack gap={2}>
                          <Button size="sm" variant="primary" label={`Choose options for ${w.name}`} href={`/product/${w.slug}`} onClick={close}>
                            Choose options
                          </Button>
                          <Button size="sm" variant="ghost" label={`Remove ${w.name}`} onClick={() => toggleWish(w)}>
                            Remove
                          </Button>
                        </HStack>
                      </VStack>
                    }
                  />
                ))}
              </List>
            )}
          </LayoutContent>
        }
      />
    </Drawer>
  );
}

/** Shows the store's short confirmations ("Added to your bag") as Astryx toasts. */
export function Toast() {
  const { toast } = useStore();
  const showToast = useToast();
  useEffect(() => {
    if (toast) showToast({ body: toast, uniqueID: "store-toast" });
  }, [toast, showToast]);
  return null;
}
