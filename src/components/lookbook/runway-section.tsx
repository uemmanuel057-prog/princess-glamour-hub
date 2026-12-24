"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronLeft, ChevronRight, Pause, Play, ShoppingBag } from "lucide-react";
import type { Look, LookPin } from "@/lib/looks";
import { LookDrawer, type DrawerState } from "./look-drawer";
import { ModelCard } from "./model-card";
import { createTicker, isSettled, mod, stepSpring, wrap, type Spring } from "./spring";

export type RunwayMode = "ring" | "scroll";

type StageProps = {
  looks: Look[];
  isCalibrating: boolean;
  /** True while a look's pieces are open in the drawer: the ring holds still. */
  isPaused: boolean;
  onPin: (look: number, pin: LookPin) => void;
  onShopLook: (look: number) => void;
};

const noop = () => () => {};
const useQueryFlag = (name: string) =>
  useSyncExternalStore(noop, () => new URLSearchParams(window.location.search).has(name), () => false);
const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Homepage runway lookbook.
 * mode="ring": a 3D circular runway that turns slowly on its own (paused on hover, focus, touch, or with the pause button);
 *   drag, swipe, horizontal wheel or arrow keys turn it by hand.
 * mode="scroll": the section pins and vertical scrolling walks the models down a diagonal runway.
 * Models always face the camera. Motion is transform/opacity only, driven by a critically damped spring.
 */
export function RunwaySection({ looks, mode: initialMode = "ring" }: { looks: Look[]; mode?: RunwayMode }) {
  const [mode, setMode] = useState<RunwayMode>(initialMode);
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const isCalibrating = useQueryFlag("calibrate");

  const onPin = useCallback((look: number, pin: LookPin) => setDrawer({ look, pin: pin.n, view: "item" }), []);
  const onShopLook = useCallback((look: number) => setDrawer({ look, pin: looks[look].pins[0]?.n ?? 1, view: "look" }), [looks]);

  if (looks.length === 0) return null;
  const Stage = mode === "ring" ? RingStage : WalkStage;

  return (
    <VStack gap={4}>
      <HStack hAlign="center">
        <SegmentedControl label="Runway view" value={mode} onChange={(v) => setMode(v as RunwayMode)} size="sm">
          <SegmentedControlItem value="ring" label="Runway ring" />
          <SegmentedControlItem value="scroll" label="Walk the runway" />
        </SegmentedControl>
      </HStack>
      <Stage looks={looks} isCalibrating={isCalibrating} isPaused={drawer !== null} onPin={onPin} onShopLook={onShopLook} />
      {isCalibrating && <CalibrationReadout />}
      <LookDrawer looks={looks} state={drawer} onChange={setDrawer} />
    </VStack>
  );
}

/* ───────────────────────────── Ring ───────────────────────────── */

/** Auto-rotation speed in looks per second (one look every ~3.5 s). */
const SPIN_SPEED = 0.28;
/** After someone turns the ring by hand, wait this long before it starts turning on its own again. */
const RESUME_AFTER_MS = 6000;

function RingStage({ looks, isCalibrating, isPaused, onPin, onShopLook }: StageProps) {
  const n = looks.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const spring = useRef<Spring>({ x: 0, v: 0, target: 0 });
  const geo = useRef({ R: 380, step: 260 });
  const focusedRef = useRef(false);
  const api = useRef<{ kick: () => void; hold: () => void; goTo: (i: number) => void; nudge: (dir: number) => void }>({ kick: () => {}, hold: () => {}, goTo: () => {}, nudge: () => {} });
  const drag = useRef<{ x0: number; pos0: number; isMoved: boolean; id: number; samples: { t: number; x: number }[] } | null>(null);

  const [size, setSize] = useState({ card: 220, R: 380 });
  const [active, setActive] = useState(0);
  const [isMoving, setMoving] = useState(false);
  const [isFocused, setFocused] = useState(false);
  const [isPlaying, setPlaying] = useState(true);
  const [isSpinning, setSpinning] = useState(false);
  /** Everything that decides whether the ring turns on its own; read every frame without re-rendering. */
  const auto = useRef({ isPlaying: true, isPaused: false, isHovered: false, hasFocusWithin: false, isInView: false, resumeAt: 0 });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let activeIdx = 0;
    let moving = false;
    let spinning = false;
    let resumeTimer = 0;

    const shouldSpin = () => {
      const a = auto.current;
      return (
        a.isPlaying && !a.isPaused && !a.isHovered && !a.hasFocusWithin && a.isInView && !focusedRef.current && !drag.current &&
        performance.now() >= a.resumeAt && document.visibilityState === "visible" && !prefersReducedMotion()
      );
    };
    /** Hand control: stop spinning now and start again a little after the last touch. */
    const holdAutoSpin = () => {
      auto.current.resumeAt = performance.now() + RESUME_AFTER_MS;
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => api.current.kick(), RESUME_AFTER_MS + 50);
    };

    const paint = () => {
      const { R } = geo.current;
      const s = spring.current;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = wrap(i - s.x, n);
        const a = (d / n) * Math.PI * 2;
        const front = (Math.cos(a) + 1) / 2;
        const isFront = Math.abs(d) < 0.5;
        const lift = focusedRef.current && isFront ? 1.06 : 1;
        el.style.transform = `translate3d(${(Math.sin(a) * R).toFixed(1)}px,0,${((Math.cos(a) - 1) * R).toFixed(1)}px) scale(${lift})`;
        el.style.opacity = ((0.18 + 0.82 * front ** 1.4) * (focusedRef.current && !isFront ? 0.3 : 1)).toFixed(3);
      });
    };

    const ticker = createTicker((dt) => {
      const s = spring.current;
      const spin = shouldSpin();
      if (spin) {
        // Turn steadily; the spring is bypassed so there is no easing between looks.
        s.x += dt * SPIN_SPEED;
        s.target = s.x;
        s.v = SPIN_SPEED;
      } else {
        // On stopping, glide on to the next look rather than snapping back.
        if (spinning) s.target = Math.round(s.x + 0.3);
        stepSpring(s, dt, prefersReducedMotion() ? 60 : 9);
      }
      if (spin !== spinning) setSpinning((spinning = spin));
      paint();
      const idx = mod(Math.round(s.target), n);
      if (idx !== activeIdx) setActive((activeIdx = idx));
      const running = spin || Boolean(drag.current?.isMoved) || !isSettled(s);
      if (running !== moving) setMoving((moving = running));
      return running;
    });

    api.current = {
      kick: () => ticker.kick(),
      hold: () => {
        holdAutoSpin();
        ticker.kick();
      },
      goTo: (i) => {
        holdAutoSpin();
        const s = spring.current;
        const base = Math.round(s.target);
        s.target = base + wrap(i - mod(base, n), n);
        ticker.kick();
      },
      nudge: (dir) => {
        holdAutoSpin();
        spring.current.target = Math.round(spring.current.target) + dir;
        ticker.kick();
      },
    };

    const measure = () => {
      const w = root.clientWidth;
      const card = Math.round(w < 640 ? Math.max(130, w * 0.44) : Math.min(250, Math.max(150, w * 0.18)));
      const R = Math.round(w < 640 ? w * 0.64 : Math.min(w * 0.36, 560));
      geo.current = { R, step: w < 640 ? w * 0.45 : card * 1.3 };
      setSize({ card, R });
      paint();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    measure();

    let acc = 0;
    let lastStep = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical wheel keeps scrolling the page
      e.preventDefault();
      acc += e.deltaX;
      if (Math.abs(acc) > 40 && e.timeStamp - lastStep > 220) {
        api.current.nudge(Math.sign(acc));
        acc = 0;
        lastStep = e.timeStamp;
      }
    };
    root.addEventListener("wheel", onWheel, { passive: false });

    const io = new IntersectionObserver(([e]) => {
      auto.current.isInView = e.isIntersecting;
      ticker.kick();
    }, { threshold: 0.35 });
    io.observe(root);
    const onVisibility = () => ticker.kick();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      ticker.stop();
      ro.disconnect();
      io.disconnect();
      window.clearTimeout(resumeTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("wheel", onWheel);
    };
  }, [n]);

  useEffect(() => {
    focusedRef.current = isFocused;
    api.current.kick();
  }, [isFocused]);

  useEffect(() => {
    auto.current.isPlaying = isPlaying;
    auto.current.isPaused = isPaused;
    api.current.kick();
  }, [isPlaying, isPaused]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { x0: e.clientX, pos0: spring.current.x, isMoved: false, id: e.pointerId, samples: [{ t: e.timeStamp, x: e.clientX }] };
    api.current.hold();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0;
    if (!d.isMoved && Math.abs(dx) > 8) {
      d.isMoved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!d.isMoved) return;
    const s = spring.current;
    s.x = s.target = d.pos0 - dx / geo.current.step;
    s.v = 0;
    d.samples.push({ t: e.timeStamp, x: e.clientX });
    if (d.samples.length > 5) d.samples.shift();
    api.current.kick();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || e.pointerId !== d.id) return;
    if (d.isMoved) {
      const a = d.samples[0];
      const b = d.samples[d.samples.length - 1];
      const velocity = -(((b.x - a.x) / Math.max(1, b.t - a.t)) * 1000) / geo.current.step; // looks per second
      const s = spring.current;
      s.v = velocity;
      s.target = Math.round(s.x + velocity * 0.18);
      api.current.kick();
      return;
    }
    const card = (e.target as HTMLElement).closest<HTMLElement>("[data-look]");
    if (!card) return setFocused(false);
    const i = Number(card.dataset.look);
    if (i !== active) api.current.goTo(i);
    setFocused(true);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") api.current.nudge(1);
    else if (e.key === "ArrowLeft") api.current.nudge(-1);
    else if (e.key === "Escape") setFocused(false);
    else if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) setFocused(true);
    else return;
    e.preventDefault();
  };

  const look = looks[active];
  const floor = size.R * 2 + size.card;

  return (
    <VStack gap={3}>
      <div
        ref={rootRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Runway looks. Left and right arrows turn the runway, Enter shows the pieces on the front model."
        className="relative w-full cursor-grab touch-pan-y overflow-hidden rounded-3xl outline-none [perspective-origin:50%_12%] [perspective:1100px] focus-visible:ring-2 focus-visible:ring-gold active:cursor-grabbing"
        style={{ height: size.card * 2 + 110 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") auto.current.isHovered = true;
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          auto.current.isHovered = false;
          api.current.kick();
        }}
        onFocus={() => (auto.current.hasFocusWithin = true)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          auto.current.hasFocusWithin = false;
          api.current.kick();
        }}
        onKeyDown={onKeyDown}
      >
        <div className="absolute inset-x-0 bottom-14 h-0 [transform-style:preserve-3d]">
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 rounded-full border-2 border-gold/50 bg-[radial-gradient(closest-side,rgba(241,216,113,.16),rgba(241,216,113,.04)_70%,transparent)] shadow-[0_0_80px_rgba(241,216,113,.18)]"
            style={{ width: floor, height: floor, marginLeft: -floor / 2, top: -floor / 2, transform: `translateZ(${-size.R}px) rotateX(90deg)` }}
          />
          {looks.map((l, i) => (
            <ModelCard
              key={l.id}
              ref={(el) => { cards.current[i] = el; }}
              look={l}
              index={i}
              width={size.card}
              hasPins={isFocused && !isMoving && i === active}
              isCalibrating={isCalibrating}
              onPin={(pin) => onPin(i, pin)}
            />
          ))}
        </div>
      </div>

      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Button label="Previous look" icon={<Icon icon={ChevronLeft} />} isIconOnly variant="secondary" onClick={() => api.current.nudge(-1)} />
        <VStack gap={0.5} hAlign="center" aria-live={isSpinning ? "off" : "polite"}>
          <Text type="supporting" color="accent" weight="semibold">
            Look {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </Text>
          <Text weight="semibold">{look.title}</Text>
          <Text type="supporting" color="secondary">
            {isFocused ? "Tap a number to shop each piece" : "Tap the model in front to see the pieces"}
          </Text>
        </VStack>
        <Button label="Next look" icon={<Icon icon={ChevronRight} />} isIconOnly variant="secondary" onClick={() => api.current.nudge(1)} />
      </HStack>
      <HStack hAlign="center" gap={2}>
        <IconButton
          label={isPlaying ? "Pause the runway" : "Play the runway"}
          tooltip={isPlaying ? "Pause" : "Play"}
          icon={<Icon icon={isPlaying ? Pause : Play} />}
          variant="secondary"
          onClick={() => setPlaying((p) => !p)}
        />
        <Button label={`Shop the full look: ${look.title}`} icon={<Icon icon={ShoppingBag} />} variant="primary" onClick={() => onShopLook(active)}>
          Shop this look
        </Button>
      </HStack>
    </VStack>
  );
}

/* ───────────────────────────── Scroll (walk) ───────────────────────────── */

function WalkStage({ looks, isCalibrating, onPin, onShopLook }: StageProps) {
  const n = looks.length;
  const outerRef = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const runwayRef = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring>({ x: 0, v: 0, target: 0 });
  const geo = useRef({ dx: 260, dz: 700 });
  const [dims, setDims] = useState({ card: 220, dx: 260 });
  const card = dims.card;
  const [active, setActive] = useState(0);
  const [isArrived, setArrived] = useState(true);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    let activeIdx = 0;
    let arrived = true;

    const paint = () => {
      const s = spring.current;
      const { dx, dz } = geo.current;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - s.x;
        el.style.visibility = d > 4.6 || d < -0.9 ? "hidden" : "visible";
        el.style.transform = `translate3d(${(d * dx).toFixed(1)}px,0,${(-d * dz).toFixed(1)}px)`;
        el.style.opacity = (d < 0 ? Math.max(0, 1 + d * 1.4) : Math.max(0, 1 - d * 0.2)).toFixed(3);
      });
      const strip = runwayRef.current;
      if (strip) {
        const mid = (n - 1) / 2 + 0.5 - s.x;
        strip.style.transform = `translate3d(${(mid * dx).toFixed(1)}px,0,${(-mid * dz).toFixed(1)}px) rotateY(${Math.atan2(-dx, dz)}rad) rotateX(90deg)`;
      }
    };

    const ticker = createTicker((dt) => {
      const s = spring.current;
      stepSpring(s, dt, prefersReducedMotion() ? 60 : 10);
      paint();
      const idx = Math.min(n - 1, Math.max(0, Math.round(s.x)));
      if (idx !== activeIdx) setActive((activeIdx = idx));
      const near = Math.abs(s.x - idx) < 0.12;
      if (near !== arrived) setArrived((arrived = near));
      return !isSettled(s);
    });

    // Scroll drives the walk; when scrolling pauses, the nearest model steps to the front so its pins show.
    let settle = 0;
    const onScroll = () => {
      const r = outer.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total))) * (n - 1);
      spring.current.target = p;
      ticker.kick();
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        spring.current.target = Math.round(p);
        ticker.kick();
      }, 160);
    };
    const measure = () => {
      const w = outer.clientWidth;
      const c = Math.round(w < 640 ? Math.max(140, w * 0.46) : Math.min(260, Math.max(170, w * 0.2)));
      const dx = w < 640 ? w * 0.3 : w * 0.2;
      geo.current = { dx, dz: 700 };
      setDims({ card: c, dx });
      onScroll();
      paint();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    measure();
    spring.current.x = spring.current.target;
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(settle);
      ticker.stop();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [n]);

  /** Tapping a model scrolls the page to the point where it is at the front. */
  const walkTo = (i: number) => {
    const outer = outerRef.current;
    if (!outer) return;
    const r = outer.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    window.scrollTo({ top: window.scrollY + r.top + (i / Math.max(1, n - 1)) * total + 1, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const look = looks[active];
  const runwayLength = Math.hypot(dims.dx, 700) * (n + 2);

  return (
    <div ref={outerRef} className="relative" style={{ height: `${(n - 1) * 70 + 100}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden [perspective-origin:50%_28%] [perspective:900px]">
        <div
          className="absolute inset-x-0 bottom-[32svh] h-0 [transform-style:preserve-3d] md:bottom-[22svh]"
          onClick={(e) => {
            const el = (e.target as HTMLElement).closest<HTMLElement>("[data-look]");
            if (el) walkTo(Number(el.dataset.look));
          }}
        >
          <div
            ref={runwayRef}
            aria-hidden
            className="pointer-events-none absolute left-1/2 border-x-2 border-gold/60 bg-[linear-gradient(90deg,transparent_49.5%,rgba(241,216,113,.35)_49.5%,rgba(241,216,113,.35)_50.5%,transparent_50.5%),linear-gradient(180deg,rgba(241,216,113,.02),rgba(241,216,113,.14))] will-change-transform"
            style={{ width: card * 1.5, height: runwayLength, marginLeft: (-card * 1.5) / 2, top: -runwayLength / 2 }}
          />
          {looks.map((l, i) => (
            <ModelCard
              key={l.id}
              ref={(el) => { cards.current[i] = el; }}
              look={l}
              index={i}
              width={card}
              hasPins={isArrived && i === active}
              isCalibrating={isCalibrating}
              onPin={(pin) => onPin(i, pin)}
            />
          ))}
        </div>

        <VStack gap={2} hAlign="center" className="absolute inset-x-0 bottom-24 px-4 md:bottom-6" aria-live="polite">
          <Text type="supporting" color="accent" weight="semibold">
            Look {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </Text>
          <Text weight="semibold">{look.title}</Text>
          <Text type="supporting" color="secondary">
            {active < n - 1 ? "Scroll to walk the runway · tap a number to shop" : "Tap a number to shop each piece"}
          </Text>
          <Button label={`Shop the full look: ${look.title}`} icon={<Icon icon={ShoppingBag} />} variant="primary" size="sm" onClick={() => onShopLook(active)}>
            Shop this look
          </Button>
        </VStack>
      </div>
    </div>
  );
}

/* ───────────────────────────── Calibration ───────────────────────────── */

/** With ?calibrate=1: hover a model to read the [x, y] of a point on the photo. */
function CalibrationReadout() {
  const [xy, setXy] = useState<string>("Hover a model to read its coordinates");
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-look]");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      setXy(`Look ${Number(el.dataset.look) + 1}: [${x.toFixed(3)}, ${y.toFixed(3)}]`);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return (
    <HStack hAlign="center">
      <Text type="code">{xy}</Text>
    </HStack>
  );
}
