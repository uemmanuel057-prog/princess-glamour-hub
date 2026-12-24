import sharp from "sharp";

/** Every runway photo is stored at this size: a 1:2 transparent WebP. */
export const LOOK_FRAME = { width: 600, height: 1200 } as const;

export class LookPhotoError extends Error {}

/**
 * Turns an uploaded model photo into a runway cutout.
 * The photo must already have a transparent background (a PNG or WebP cutout).
 * Keeps the photo's own framing (full height), crops a 1:2 window centred on the model, and saves a 600×1200 WebP.
 * Returns the WebP and where the 1:2 window sat in the original, so pins placed on the original can be converted.
 */
export async function makeLookPhoto(input: Buffer) {
  const img = sharp(input, { failOn: "error" }).rotate().ensureAlpha();
  const { data, info } = await img.clone().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels } = info;
  if (W < 300 || H < 600) throw new LookPhotoError("The photo is too small. Use one at least 600 × 1200 pixels.");

  let minX = W, maxX = -1, minY = H, maxY = -1, clear = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = data[(y * W + x) * channels + 3];
      if (a < 8) clear++;
      if (a > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) throw new LookPhotoError("The photo is empty.");
  if (clear / (W * H) < 0.2)
    throw new LookPhotoError("The photo needs a transparent background. Upload a PNG or WebP cutout of the model with the background removed.");

  // 1:2 window, full photo height, centred on the model (wider and taller if the model needs it).
  const winH = Math.max(H, Math.ceil((maxX - minX + 1) * 2));
  const winW = Math.round(winH / 2);
  const left = Math.round((minX + maxX) / 2 - winW / 2);
  const top = H - winH; // ≤ 0: extra space goes above the head

  const out = await sharp({ create: { width: winW, height: winH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{
      input: await img.clone().extract({ left: Math.max(0, left), top: 0, width: Math.min(W, left + winW) - Math.max(0, left), height: H }).png().toBuffer(),
      left: Math.max(0, -left),
      top: -top,
    }])
    .png()
    .toBuffer();
  const webp = await sharp(out)
    .resize(LOOK_FRAME.width, LOOK_FRAME.height)
    .webp({ quality: 86, alphaQuality: 90, effort: 5 })
    .toBuffer();

  /** Converts a point on the original photo (pixels) to a fraction of the runway frame. */
  const toFrame = (px: number, py: number): [number, number] => [(px - left) / winW, (py - top) / winH];
  return { webp, ...LOOK_FRAME, toFrame };
}

/** A close-up box around a pin, as fractions of the frame; size is the box width as a fraction of the frame width. */
export function cropAround([x, y]: [number, number], size: number): [number, number, number, number] {
  const w = Math.min(1, size);
  const h = Math.min(1, size / 2); // the frame is 1:2, so this box is square on screen
  const clamp = (v: number, span: number) => Math.min(Math.max(v, 0), 1 - span);
  return [clamp(x - w / 2, w), clamp(y - h / 2, h), w, h].map((v) => Math.round(v * 1000) / 1000) as [number, number, number, number];
}
