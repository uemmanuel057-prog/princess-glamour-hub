/**
 * Critically damped spring, solved exactly each frame (stable at any frame rate, never overshoots).
 * `x` chases `target`; `omega` sets the speed (higher = snappier, ~9 settles in about half a second).
 */
export type Spring = { x: number; v: number; target: number };

export function stepSpring(s: Spring, dt: number, omega: number) {
  const delta = s.x - s.target;
  const k = s.v + omega * delta;
  const e = Math.exp(-omega * dt);
  s.x = s.target + (delta + k * dt) * e;
  s.v = (s.v - omega * k * dt) * e;
}

export const isSettled = (s: Spring) => Math.abs(s.x - s.target) < 1e-4 && Math.abs(s.v) < 1e-4;

/** Runs `frame(dt)` on requestAnimationFrame while it returns true; `kick()` restarts it. */
export function createTicker(frame: (dt: number) => boolean) {
  let raf = 0;
  let last = 0;
  const loop = (t: number) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    raf = frame(dt) ? requestAnimationFrame(loop) : 0;
    if (!raf) last = 0;
  };
  return {
    kick() {
      if (!raf) raf = requestAnimationFrame(loop);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    },
  };
}

/** Wraps an index distance into [-n/2, n/2) so the ring always turns the short way. */
export const wrap = (d: number, n: number) => ((((d + n / 2) % n) + n) % n) - n / 2;
export const mod = (i: number, n: number) => ((i % n) + n) % n;
