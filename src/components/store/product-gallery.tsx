"use client";

import Image from "next/image";
import { useState } from "react";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { ProductImage } from "@/components/ui/primitives";

/** Image gallery with thumbnails and hover / tap-to-zoom. */
export function ProductGallery({ images, name, priority }: { images: string[]; name: string; priority?: boolean }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const src = images[active] ?? null;

  function move(e: React.PointerEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  }

  return (
    <VStack gap={3}>
      {src ? (
        <button
          type="button"
          className={`relative aspect-[4/5] overflow-hidden rounded-2xl bg-sunk ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
          onPointerMove={move}
          onPointerLeave={() => setZoom(false)}
          onClick={() => setZoom((z) => !z)}
          aria-label={zoom ? "Zoom out" : "Zoom in"}
        >
          <span className="absolute inset-0 transition-transform duration-200" style={{ transform: zoom ? "scale(2.2)" : "none", transformOrigin: origin }}>
            <ProductImage src={src} alt={name} priority={priority} sizes="(min-width: 768px) 50vw, 100vw" />
          </span>
        </button>
      ) : (
        <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-sunk">
          <ProductImage src={null} alt={name} />
        </span>
      )}
      {images.length > 1 && (
        <HStack gap={2} wrap="wrap">
          {images.map((img, i) => (
            <button
              key={img + i}
              type="button"
              onClick={() => { setActive(i); setZoom(false); }}
              className={`relative h-20 w-16 overflow-hidden rounded-lg border-2 ${i === active ? "border-gold" : "border-transparent opacity-70 hover:opacity-100"}`}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === active || undefined}
            >
              <Image src={img} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </HStack>
      )}
    </VStack>
  );
}
