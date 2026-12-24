/**
 * The launch runway: six model cutouts from content/lookbook/, with numbered pins on the pieces they wear.
 * Pin points are pixels on the original 1500×2000 photos; close-up = width of the zoom box as a fraction of the frame.
 * After launch, looks are edited in Admin → Lookbook; this only fills an empty table (or `npm run looks:import`).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PrismaClient } from "../src/generated/prisma/client";
import { cropAround, makeLookPhoto } from "../src/lib/look-photo";

type Pin = { product?: string; label: string; at: [number, number]; zoom: number };
type Seed = { file: string; title: string; subtitle: string; modelAlt: string; pins: Pin[] };

export const LOOKS: Seed[] = [
  {
    file: "look-01-gold-sequin-gown.webp",
    title: "Luxury Gown",
    subtitle: "Golden sequins, a tiara and stacked bangles",
    modelAlt: "Model in a floor-length gold sequin gown with a gold tiara, drop earrings and stacked gold bangles",
    pins: [
      { product: "golden-sequin-gown", label: "Golden Sequin Gown", at: [750, 1250], zoom: 0.7 },
      { product: "gold-bangle-stack", label: "Gold Bangle Stack", at: [530, 1055], zoom: 0.2 },
      { product: "rose-gold-solitaire-ring", label: "Rose Gold Solitaire Ring", at: [966, 1156], zoom: 0.16 },
    ],
  },
  {
    file: "look-02-satin-gown.webp",
    title: "Evening Black Dress",
    subtitle: "Midnight satin with gold clasps",
    modelAlt: "Model with long braids in a black satin cowl-neck gown with gold strap clasps, gold hoops and stacked bangles",
    pins: [
      { product: "midnight-satin-gown", label: "Midnight Satin Gown", at: [750, 1150], zoom: 0.7 },
      { product: "gold-bangle-stack", label: "Gold Bangle Stack", at: [536, 1050], zoom: 0.2 },
    ],
  },
  {
    file: "look-03-crown-tracksuit.webp",
    title: "Tracksuit & Cap",
    subtitle: "The crown tracksuit, piped in gold",
    modelAlt: "Model in a black track jacket and joggers with gold piping, a black crown cap, a gold watch and black sneakers",
    pins: [
      { product: "crown-face-cap", label: "Crown Face Cap", at: [757, 95], zoom: 0.26 },
      { product: "crown-track-jacket", label: "Crown Track Jacket", at: [745, 700], zoom: 0.6 },
      { product: "essential-joggers", label: "Essential Joggers", at: [690, 1450], zoom: 0.55 },
      { product: "midnight-gold-watch", label: "Midnight Gold Wristwatch", at: [990, 1042], zoom: 0.16 },
      { product: "crown-court-sneakers", label: "Crown Court Sneakers", at: [605, 1850], zoom: 0.32 },
    ],
  },
  {
    file: "look-04-tee-trousers.webp",
    title: "Tee & Tailored Trousers",
    subtitle: "Crown tee, sharp tailoring",
    modelAlt: "Model with braided hair in a black gold-crown tee, belted black tailored trousers, gold hoops and a gold watch",
    pins: [
      { product: "crown-logo-tee", label: "Crown Logo Tee", at: [750, 640], zoom: 0.5 },
      { product: "tailored-trousers", label: "Tailored Straight Trousers", at: [725, 1350], zoom: 0.6 },
      { product: "midnight-gold-watch", label: "Midnight Gold Wristwatch", at: [960, 1045], zoom: 0.16 },
    ],
  },
  {
    file: "look-05-hoodie-joggers.webp",
    title: "Hoodie, Joggers & Handbag",
    subtitle: "Streetwear with a golden crown",
    modelAlt: "Model in a black gold-crown hoodie and joggers, black sneakers and a gold watch, carrying a black handbag",
    pins: [
      { product: "signature-hoodie", label: "Signature Hoodie", at: [750, 690], zoom: 0.6 },
      { product: "crown-joggers", label: "Crown Joggers", at: [690, 1450], zoom: 0.55 },
      { product: "dome-handbag", label: "Structured Dome Handbag", at: [990, 1400], zoom: 0.36 },
      { product: "midnight-gold-watch", label: "Midnight Gold Wristwatch", at: [1000, 1040], zoom: 0.16 },
      { product: "crown-court-sneakers", label: "Crown Court Sneakers", at: [605, 1850], zoom: 0.32 },
    ],
  },
  {
    file: "look-06-gold-trim-blazer.webp",
    title: "Gold-Trim Power Suit",
    subtitle: "Double-breasted blazer and pencil skirt",
    modelAlt: "Model with curly hair in a black double-breasted blazer with gold trim and buttons, a black pencil skirt and gold jewellery",
    pins: [
      { product: "gold-trim-blazer", label: "Gold-Trim Blazer", at: [760, 680], zoom: 0.6 },
      { product: "black-pencil-skirt", label: "Black Pencil Skirt", at: [750, 1250], zoom: 0.5 },
      { product: "gold-bangle-stack", label: "Gold Bangle Stack", at: [540, 1045], zoom: 0.2 },
    ],
  },
];

export async function seedLooks(db: PrismaClient, { replace = false } = {}) {
  if (!replace && (await db.look.count()) > 0) return;
  if (replace) await db.look.deleteMany();
  const products = await db.product.findMany({ select: { id: true, slug: true } });
  const idOf = new Map(products.map((p) => [p.slug, p.id]));

  for (const [i, l] of LOOKS.entries()) {
    const photo = await makeLookPhoto(await readFile(join(process.cwd(), "content", "lookbook", l.file)));
    await db.look.create({
      data: {
        title: l.title,
        subtitle: l.subtitle,
        modelAlt: l.modelAlt,
        photo: new Uint8Array(photo.webp),
        width: photo.width,
        height: photo.height,
        sortOrder: (i + 1) * 10,
        pins: {
          create: l.pins.map((p, j) => {
            const [x, y] = photo.toFrame(...p.at);
            const [cropX, cropY, cropW, cropH] = cropAround([x, y], p.zoom);
            return { n: j + 1, label: p.label, productId: p.product ? (idOf.get(p.product) ?? null) : null, x, y, cropX, cropY, cropW, cropH };
          }),
        },
      },
    });
  }
  console.log(`Runway: ${LOOKS.length} looks.`);
}
