"use client";

import Image from "next/image";
import { forwardRef } from "react";
import { naira } from "@/lib/money";
import type { Look, LookPin } from "@/lib/looks";

type Props = {
  look: Look;
  index: number;
  width: number;
  hasPins: boolean;
  isCalibrating: boolean;
  onPin: (pin: LookPin) => void;
};

/**
 * One runway model: the full-length photo plus its numbered pins.
 * Its position on the runway is set from outside (transform only), so it never re-renders while moving.
 */
export const ModelCard = forwardRef<HTMLDivElement, Props>(function ModelCard({ look, index, width, hasPins, isCalibrating, onPin }, ref) {
  const height = (width * look.height) / look.width;
  return (
    <div
      ref={ref}
      data-look={index}
      className="absolute bottom-0 left-1/2 cursor-pointer select-none will-change-transform [backface-visibility:hidden]"
      style={{ width, height, marginLeft: -width / 2 }}
    >
      <Image
        src={look.image}
        alt={`Look ${index + 1}, ${look.title}: ${look.modelAlt}`}
        fill
        draggable={false}
        unoptimized
        sizes="(min-width: 768px) 260px, 45vw"
        className="pointer-events-none object-contain"
      />
      {look.pins.map((pin) => (
        <button
          key={pin.n}
          type="button"
          tabIndex={hasPins ? 0 : -1}
          aria-hidden={!hasPins}
          onClick={(e) => {
            e.stopPropagation();
            onPin(pin);
          }}
          aria-label={`${pin.n}: ${pin.product?.name ?? pin.label}${pin.product ? `, ${naira(pin.product.price)}` : ""}`}
          className={`group absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none transition-opacity duration-300 ${hasPins ? "opacity-100" : "pointer-events-none opacity-0"}`}
          style={{ left: `${pin.at[0] * 100}%`, top: `${pin.at[1] * 100}%`, transitionDelay: hasPins ? `${pin.n * 70}ms` : "0ms" }}
        >
          <span className="absolute inset-1 animate-ping rounded-full bg-gold/40 motion-reduce:animate-none" />
          <span className="relative grid size-7 place-items-center rounded-full bg-gold text-[0.8rem] font-bold text-black shadow-lg ring-2 ring-black transition-transform group-hover:scale-110 group-focus-visible:scale-110 group-focus-visible:ring-ivory">
            {pin.n}
          </span>
        </button>
      ))}
      {isCalibrating && <CalibrationLayer look={look} />}
    </div>
  );
});

/** Dev overlay (?calibrate=1): black dots at pin points, dashed red boxes at crop bounds. */
function CalibrationLayer({ look }: { look: Look }) {
  return (
    <>
    {look.pins.map((p) => (
      <i key={p.n} className="pointer-events-none absolute z-20 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black ring-2 ring-white" style={{ left: `${p.at[0] * 100}%`, top: `${p.at[1] * 100}%` }} />
    ))}
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
      {look.pins.map((p) => (
        <g key={p.n}>
          <rect x={p.crop[0]} y={p.crop[1]} width={p.crop[2]} height={p.crop[3]} fill="none" stroke="red" strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
    </>
  );
}
