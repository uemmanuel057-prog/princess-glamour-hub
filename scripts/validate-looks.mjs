// Checks content/looks.json before it goes live.
//   npm run looks:check                 structure, coordinates, crop boxes, image files and sizes
//   npm run looks:check -- --db         also checks every product slug exists and is active (needs DATABASE_URL)
//   npm run looks:check -- --overlay    also writes .lookbook-calibration/look-N.svg: each photo with
//                                       black dots at the pins and dashed red boxes at the crops
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

let data;
try {
  data = JSON.parse(readFileSync(join(root, "content", "looks.json"), "utf8"));
} catch (e) {
  console.error(`content/looks.json could not be read: ${e.message}`);
  process.exit(1);
}

const inUnit = (v) => typeof v === "number" && v >= 0 && v <= 1;
const frame = data.frame ?? {};
if (!(frame.width > 0 && frame.height > 0)) err("frame", "needs a positive width and height (the photo size all looks share)");
if (!Array.isArray(data.looks) || data.looks.length === 0) err("looks", "needs at least one look");

/** Pixel size of an image file (SVG viewBox, PNG, JPEG or WebP), or null if unknown. */
function imageSize(file) {
  const buf = readFileSync(file);
  const ext = extname(file).toLowerCase();
  if (ext === ".svg") {
    const m = buf.toString("utf8").match(/viewBox="\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/);
    return m ? { width: +m[1], height: +m[2] } : null;
  }
  if (ext === ".png") return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (ext === ".webp" && buf.toString("ascii", 12, 16) === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (ext === ".webp" && buf.toString("ascii", 12, 16) === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (ext === ".jpg" || ext === ".jpeg") {
    for (let i = 2; i < buf.length; ) {
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** The image the site shows: the real photo once its file exists, else the placeholder. */
function shownImage(look) {
  for (const p of [look.photo, look.placeholder]) if (p && existsSync(join(root, "public", p.replace(/^\//, "")))) return p;
  return null;
}

const ids = new Set();
const slugs = new Set();
for (const [li, look] of (data.looks ?? []).entries()) {
  const where = `look ${li + 1} (${look.id ?? "no id"})`;
  if (!look.id) err(where, "missing id");
  else if (ids.has(look.id)) err(where, "id is used twice");
  ids.add(look.id);
  if (!look.title) err(where, "missing title");
  const w = look.width ?? frame.width;
  const h = look.height ?? frame.height;

  if (!look.skinTone) warn(where, "add a skinTone (part of the casting brief)");
  if (!look.modelAlt) err(where, "missing modelAlt (what screen readers say about the photo)");
  if (!look.photo && !look.placeholder) err(where, "needs a photo or a placeholder path");
  const image = shownImage(look);
  if (!image) err(where, `no image found: add public${look.photo ?? look.placeholder}`);
  else {
    const size = imageSize(join(root, "public", image.replace(/^\//, "")));
    if (!size) warn(where, `could not read the size of ${image}`);
    else if (Math.abs(size.width / size.height - w / h) > 0.01)
      err(where, `${image} is ${size.width}x${size.height}; its shape must match ${w}x${h} or the pins will drift (set width/height on the look, or re-crop the photo)`);
    if (image !== look.photo) warn(where, `still uses placeholder art (photo goes in public${look.photo})`);
  }

  const nums = new Set();
  if (!Array.isArray(look.pins) || look.pins.length === 0) err(where, "needs at least one pin");
  for (const pin of look.pins ?? []) {
    const pw = `${where} pin ${pin.n ?? "?"}`;
    if (!Number.isInteger(pin.n) || pin.n < 1) err(pw, "n must be 1, 2, 3…");
    if (nums.has(pin.n)) err(pw, "number is used twice in this look");
    nums.add(pin.n);
    if (!pin.product) err(pw, "missing product slug");
    else slugs.add(pin.product);
    if (!pin.label) warn(pw, "no label (shown if the product is missing)");
    const at = pin.at;
    if (!Array.isArray(at) || at.length !== 2 || !at.every(inUnit)) { err(pw, "at must be [x, y], each between 0 and 1"); continue; }
    const c = pin.crop;
    if (!Array.isArray(c) || c.length !== 4 || !c.every(inUnit) || c[2] <= 0 || c[3] <= 0) { err(pw, "crop must be [x, y, width, height], fractions between 0 and 1"); continue; }
    if (c[0] + c[2] > 1.0001 || c[1] + c[3] > 1.0001) err(pw, "crop runs off the edge of the photo");
    if (at[0] < c[0] || at[0] > c[0] + c[2] || at[1] < c[1] || at[1] > c[1] + c[3]) warn(pw, "the pin sits outside its own crop box");
    if (c[2] * w < 40 || c[3] * h < 40) warn(pw, "crop is under 40px: the thumbnail will be blurry");
  }
}

if (args.has("--db")) {
  try {
    process.loadEnvFile?.(join(root, ".env"));
  } catch {}
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const { rows } = await client.query(`SELECT slug, status FROM "Product" WHERE slug = ANY($1)`, [[...slugs]]);
    const found = new Map(rows.map((r) => [r.slug, r.status]));
    for (const s of slugs) {
      if (!found.has(s)) err("products", `no product with slug "${s}"`);
      else if (found.get(s) !== "ACTIVE") warn("products", `"${s}" is ${found.get(s)}: its pin will show as coming soon`);
    }
  } catch (e) {
    warn("products", `database check skipped: ${e.message}`);
  } finally {
    await client.end().catch(() => {});
  }
}

if (args.has("--overlay")) {
  const dir = join(root, ".lookbook-calibration");
  mkdirSync(dir, { recursive: true });
  for (const [li, look] of (data.looks ?? []).entries()) {
    const w = look.width ?? frame.width;
    const h = look.height ?? frame.height;
    const image = shownImage(look);
    if (!image) continue;
    const file = join(root, "public", image.replace(/^\//, ""));
    const ext = extname(file).slice(1).replace("jpg", "jpeg").replace("svg", "svg+xml");
    const href = `data:image/${ext};base64,${readFileSync(file).toString("base64")}`;
    const marks = (look.pins ?? []).map((p) => {
      const [cx, cy, cw, ch] = p.crop ?? [0, 0, 0, 0];
      const [x, y] = p.at ?? [0, 0];
      return `<rect x="${cx * w}" y="${cy * h}" width="${cw * w}" height="${ch * h}" fill="none" stroke="red" stroke-width="${w / 300}" stroke-dasharray="${w / 60} ${w / 100}"/>` +
        `<circle cx="${x * w}" cy="${y * h}" r="${w / 70}" fill="black" stroke="white" stroke-width="${w / 400}"/>` +
        `<text x="${x * w + w / 45}" y="${y * h - w / 60}" font-size="${w / 22}" font-family="sans-serif" fill="black" stroke="white" stroke-width="${w / 300}" paint-order="stroke">${p.n}</text>`;
    });
    writeFileSync(join(dir, `look-${li + 1}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#e9e6df"/><image href="${href}" width="${w}" height="${h}"/>${marks.join("")}</svg>`);
  }
  console.log(`Calibration images written to .lookbook-calibration/ (open them in a browser)`);
}

for (const w of warnings) console.log(`  warn  ${w}`);
for (const e of errors) console.log(`  FAIL  ${e}`);
console.log(`\n${data.looks?.length ?? 0} looks, ${slugs.size} products: ${errors.length} problem(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
