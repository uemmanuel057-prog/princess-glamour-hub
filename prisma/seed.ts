/**
 * Seed data for Princess Glamour Hub.
 * Run with:  npm run db:seed
 * Safe to run again: it upserts by slug / code / email.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedLooks } from "./looks-seed";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL! }, { schema: process.env.DATABASE_SCHEMA || undefined }),
});

const N = (naira: number) => naira * 100; // → kobo
const img = (f: string) => `/images/products/${f}`;

const categories = [
  { slug: "tops", name: "Tops & Tees", description: "Everyday tees and statement tops." },
  { slug: "hoodies-sweatshirts", name: "Hoodies & Sweatshirts", description: "Cosy layers that still look premium." },
  { slug: "polos", name: "Polos", description: "Smart-casual polos for every day." },
  { slug: "joggers-tracksuits", name: "Joggers & Tracksuits", description: "Comfort with a golden finish." },
  { slug: "jeans-trousers", name: "Jeans & Trousers", description: "Denim and tailored trousers." },
  { slug: "gowns", name: "Gowns", description: "Dinner, wedding and red-carpet gowns." },
  { slug: "footwear", name: "Footwear & Sneakers", description: "Sneakers, heels and slides." },
  { slug: "handbags", name: "Handbags", description: "Structured bags with gold-tone hardware." },
  { slug: "backpacks", name: "Backpacks", description: "Stylish backpacks for students on the move." },
  { slug: "caps-scarves", name: "Caps & Scarves", description: "Face caps, scarves and finishing touches." },
  { slug: "jewellery", name: "Rings & Jewellery", description: "Rings, bangles and sparkle." },
  { slug: "watches", name: "Wrist Watches", description: "Statement timepieces." },
  { slug: "eyewear", name: "Eyeglasses", description: "Fashion frames and shades." },
  { slug: "accessories", name: "Accessories", description: "Gift sets and everything else." },
  { slug: "tailoring", name: "Blazers & Skirts", description: "Sharp blazers, pencil skirts and workwear with a golden finish." },
];

type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  images: string[];
  description: string;
  sizes?: string[];
  colors?: string[];
  stock?: number;
  isNew?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
};

const products: SeedProduct[] = [
  { slug: "crown-logo-tee", name: "Crown Logo Tee", category: "tops", price: N(12000), images: [img("tee-black.jpg")],
    description: "Soft, breathable cotton tee finished with our signature gold crown print. An everyday essential that still says ‘glam’.",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black"], isNew: true, isFeatured: true, isBestSeller: true },
  { slug: "signature-hoodie", name: "Signature Hoodie", category: "hoodies-sweatshirts", price: N(25000), images: [img("hoodie-front.jpg")],
    description: "Heavyweight pullover hoodie with a gold front logo and crown emblem on the hood. Cosy, structured and made to be seen.",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black"], isFeatured: true, isBestSeller: true },
  { slug: "golden-hour-sweatshirt", name: "Golden Hour Sweatshirt", category: "hoodies-sweatshirts", price: N(17500), compareAt: N(20000),
    images: [img("sweatshirt-yellow.jpg")],
    description: "Bright, confident crewneck sweatshirt with a black crown badge on the chest. Pair with black joggers for the full golden look.",
    sizes: ["S", "M", "L", "XL"], colors: ["Gold"] },
  { slug: "crown-track-jacket", name: "Crown Track Jacket", category: "joggers-tracksuits", price: N(30000), images: [img("jacket-track.jpg")],
    description: "Clean zip-up track jacket with a bold gold crown sweep at the hem. Smart enough for a night out.",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black"], isNew: true, isFeatured: true },
  { slug: "crown-joggers", name: "Crown Joggers", category: "joggers-tracksuits", price: N(15000), images: [img("joggers-sneakers.jpg")],
    description: "Relaxed-fit joggers with elastic cuffs, drawstring waist and the gold crown on the thigh. Comfort that still looks premium.",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black"], isFeatured: true, isBestSeller: true },
  { slug: "essential-joggers", name: "Essential Joggers", category: "joggers-tracksuits", price: N(13500), compareAt: N(15000),
    images: [img("joggers-pair.jpg")],
    description: "Our best-selling everyday joggers in two easy colours. Soft fleece, tapered leg, side pockets.",
    sizes: ["S", "M", "L", "XL"], colors: ["Grey", "Black"], isBestSeller: true },
  { slug: "golden-crown-tracksuit", name: "Golden Crown Tracksuit Set", category: "joggers-tracksuits", price: N(42000), compareAt: N(48000),
    images: [img("jacket-track.jpg"), img("joggers-sneakers.jpg")],
    description: "The full set: Crown Track Jacket and matching joggers. Bundle price, ready for travel days and weekend plans.",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black"] },
  { slug: "royal-pique-polo", name: "Royal Piqué Polo", category: "polos", price: N(14000), images: [],
    description: "Classic piqué cotton polo with a small embroidered gold crown. Neat enough for lectures, meetings and Sunday lunch.",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black", "White"], isNew: true },
  { slug: "wide-leg-jeans", name: "High-Waist Wide-Leg Jeans", category: "jeans-trousers", price: N(18000), images: [],
    description: "Flattering high-waist denim with a full wide leg. Dresses up with heels or down with sneakers.",
    sizes: ["26", "28", "30", "32", "34"], colors: ["Dark Blue"], isNew: true },
  { slug: "tailored-trousers", name: "Tailored Straight Trousers", category: "jeans-trousers", price: N(16500), images: [],
    description: "Sharp, straight-leg trousers with a pressed crease and soft stretch. Office-ready, date-night approved.",
    sizes: ["28", "30", "32", "34", "36"], colors: ["Black", "Camel"] },
  { slug: "midnight-satin-gown", name: "Midnight Satin Gown", category: "gowns", price: N(45000), images: [],
    description: "Floor-length satin gown with a fluid drape and elegant neckline. Made for dinners, weddings and red-carpet moments.",
    sizes: ["S", "M", "L", "XL"], colors: ["Black", "Champagne"], isNew: true, isFeatured: true },
  { slug: "golden-sequin-gown", name: "Golden Sequin Gown", category: "gowns", price: N(58000), compareAt: N(65000), images: [],
    description: "Full-sequin evening gown that catches every light. Fitted bodice, gentle flare and a thigh-high slit.",
    sizes: ["S", "M", "L"], colors: ["Gold"] },
  { slug: "crown-court-sneakers", name: "Crown Court Sneakers", category: "footwear", price: N(28000), images: [img("sneakers-white.jpg")],
    description: "Crisp white low-top sneakers with the crown emblem on the side. Goes with everything in your wardrobe.",
    sizes: ["38", "39", "40", "41", "42", "43", "44", "45"], colors: ["White"], isNew: true, isFeatured: true, isBestSeller: true },
  { slug: "dome-handbag", name: "Structured Dome Handbag", category: "handbags", price: N(38000), images: [img("handbag-grey.jpg")],
    description: "Structured top-handle handbag in soft taupe with gold-tone hardware and a detachable strap. Classic, polished, timeless.",
    colors: ["Taupe"], isFeatured: true },
  { slug: "emerald-crown-backpack", name: "Emerald Crown Backpack", category: "backpacks", price: N(18000), images: [img("backpack.jpg")],
    description: "Roomy everyday backpack in deep emerald with gold branding. Front zip pocket and padded straps, perfect for students on the move.",
    colors: ["Emerald"], isNew: true },
  { slug: "crown-face-cap", name: "Crown Face Cap", category: "caps-scarves", price: N(6500), compareAt: N(8000), images: [img("cap-black.jpg")],
    description: "Black six-panel cap with gold embroidered logo and crown detail on the brim. Adjustable back strap.",
    colors: ["Black"], isBestSeller: true },
  { slug: "gold-stripe-scarf", name: "Gold Stripe Scarf", category: "caps-scarves", price: N(7500), images: [img("scarf.jpg")],
    description: "Soft knit scarf in gold and bronze stripes with fringed ends and crown detail.",
    colors: ["Gold / Bronze"], stock: 0 },
  { slug: "rose-gold-solitaire-ring", name: "Rose Gold Solitaire Ring", category: "jewellery", price: N(22000), images: [img("ring.jpg")],
    description: "Sparkling solitaire-style stone on an engraved rose-gold-tone band. Comes in a gift box, ready to impress.",
    sizes: ["6", "7", "8", "9"], colors: ["Rose Gold"], isNew: true },
  { slug: "gold-bangle-stack", name: "Gold Bangle Stack", category: "jewellery", price: N(15000), compareAt: N(18000), images: [img("bangles-gold.jpg")],
    description: "A set of gold-tone bangles and cuffs with stone and enamel details. Stack them up or wear one alone.",
    colors: ["Gold"] },
  { slug: "midnight-gold-watch", name: "Midnight Gold Wristwatch", category: "watches", price: N(35000), images: [img("watch-black.jpg")],
    description: "Matte black stainless-steel watch with gold hands and markers. A statement piece for every occasion.",
    colors: ["Black / Gold"], isFeatured: true, isBestSeller: true },
  { slug: "classic-black-frames", name: "Classic Black Frames", category: "eyewear", price: N(9500), images: [img("eyeglasses.jpg")],
    description: "Glossy black fashion frames with a subtle gold crown on the lens. Clean, smart and confident.",
    colors: ["Black"] },
  { slug: "glam-gift-box", name: "Glam Gift Box", category: "accessories", price: N(25000), compareAt: N(30000), images: [img("gift-box.jpg")],
    description: "A ready-to-gift black and gold box with a curated mix of accessories. Tell us who it's for on WhatsApp and we'll style it.",
    colors: ["Black / Gold"], isNew: true },
  { slug: "gold-trim-blazer", name: "Gold-Trim Blazer", category: "tailoring", price: N(42000), images: [img("blazer-gold-trim.jpg")],
    description: "Double-breasted black blazer with gold piping on the lapels and pockets and engraved gold buttons. Wear it with the pencil skirt for the full power suit.",
    sizes: ["S", "M", "L", "XL"], colors: ["Black"], isNew: true, isFeatured: true },
  { slug: "black-pencil-skirt", name: "Black Pencil Skirt", category: "tailoring", price: N(16500), images: [img("skirt-pencil.jpg")],
    description: "High-waisted, knee-length pencil skirt in smooth black stretch crepe with a back vent. Pairs with the Gold-Trim Blazer.",
    sizes: ["S", "M", "L", "XL"], colors: ["Black"], isNew: true },
];

function skuFor(slug: string, color?: string, size?: string) {
  const base = slug.split("-").map((w) => w.slice(0, 3)).join("").toUpperCase().slice(0, 10);
  const c = color ? color.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase() : "STD";
  return [base, c, size ?? "OS"].join("-");
}

async function main() {
  console.log("Seeding categories…");
  for (const [i, c] of categories.entries()) {
    await db.category.upsert({ where: { slug: c.slug }, update: { ...c, sortOrder: i }, create: { ...c, sortOrder: i } });
  }
  const cats = Object.fromEntries((await db.category.findMany()).map((c) => [c.slug, c.id]));

  console.log("Seeding products and variants…");
  for (const [pi, p] of products.entries()) {
    const data = {
      name: p.name,
      description: p.description,
      categoryId: cats[p.category],
      price: p.price,
      compareAt: p.compareAt ?? null,
      images: p.images,
      isNew: Boolean(p.isNew),
      isFeatured: Boolean(p.isFeatured),
      isBestSeller: Boolean(p.isBestSeller),
      status: "ACTIVE" as const,
    };
    const product = await db.product.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data, costPrice: Math.round((p.price * 0.55) / 5000) * 5000 } }); // sample cost (55% of price), set only once

    const colors = p.colors?.length ? p.colors : [undefined];
    const sizes = p.sizes?.length ? p.sizes : [undefined];
    let n = 0;
    for (const color of colors) {
      for (const size of sizes) {
        const sku = skuFor(p.slug, color, size);
        const stock = p.stock ?? 3 + ((pi * 7 + n * 3) % 10); // deterministic 3–12
        n++;
        await db.variant.upsert({
          where: { sku },
          update: { color: color ?? null, size: size ?? null },
          create: { sku, productId: product.id, color: color ?? null, size: size ?? null, stock },
        });
      }
    }
  }

  // Category cover images: first product photo in that category.
  for (const c of categories) {
    const first = products.find((p) => p.category === c.slug && p.images.length);
    if (first) await db.category.update({ where: { slug: c.slug }, data: { image: first.images[0] } });
  }

  console.log("Seeding delivery zones…");
  await db.shippingZone.deleteMany();
  await db.shippingZone.createMany({
    data: [
      { name: "Bayelsa & Abia (our home states)", states: ["Bayelsa", "Abia"], fee: N(2500), etaDays: "1–2 working days", sortOrder: 0 },
      { name: "South-South & South-East", states: ["Rivers", "Delta", "Akwa Ibom", "Cross River", "Edo", "Imo", "Anambra", "Enugu", "Ebonyi"], fee: N(4000), etaDays: "2–3 working days", sortOrder: 1 },
      { name: "Lagos & Abuja", states: ["Lagos", "FCT - Abuja"], fee: N(5000), etaDays: "2–4 working days", sortOrder: 2 },
      { name: "Rest of Nigeria", states: ["*"], fee: N(6000), etaDays: "3–5 working days", sortOrder: 3 },
    ],
  });

  console.log("Seeding promo codes and banners…");
  await db.promoCode.upsert({
    where: { code: "GOLDEN10" }, update: {},
    create: { code: "GOLDEN10", description: "Golden Season: 10% off orders over ₦20,000", type: "PERCENT", value: 10, minSubtotal: N(20000) },
  });
  await db.promoCode.upsert({
    where: { code: "WELCOME2K" }, update: {},
    create: { code: "WELCOME2K", description: "₦2,000 off your first order over ₦15,000", type: "FIXED", value: N(2000), minSubtotal: N(15000), maxUses: 500 },
  });
  if ((await db.banner.count()) === 0) {
    await db.banner.createMany({
      data: [
        { eyebrow: "Stay Glam, Stay Golden", title: "Luxury you can reach. Style you can feel.",
          subtitle: "Premium clothing, gowns, bags, shoes and accessories for women and men, handpicked for quality, priced for real life.",
          image: "/images/products/jacket-track.jpg", ctaLabel: "Shop new arrivals", ctaHref: "/shop?sort=new", sortOrder: 0 },
      ],
    });
  }

  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password) {
    console.log(`Ensuring admin account ${email}…`);
    await db.user.upsert({
      where: { email },
      update: { role: "ADMIN" },
      create: { email, name: "Store Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    });
  } else {
    console.log("SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set: no admin created.");
  }

  // A few sample reviews so product pages show the ratings UI. Remove before launch if you prefer.
  const reviewers = [
    { email: "ada.reviewer@example.com", name: "Ada O." },
    { email: "tari.reviewer@example.com", name: "Tari E." },
  ];
  const sample = [
    { product: "signature-hoodie", who: 0, rating: 5, title: "Heavy and soft", body: "The quality is way above the price. The gold print is clean and hasn't faded after washing." },
    { product: "signature-hoodie", who: 1, rating: 4, title: "Runs slightly big", body: "Lovely hoodie and fast delivery to Port Harcourt. I'd size down if you like a fitted look." },
    { product: "crown-court-sneakers", who: 1, rating: 5, title: "My new everyday shoe", body: "Comfortable from day one and they go with everything. Delivered to Yenagoa the next day." },
    { product: "midnight-gold-watch", who: 0, rating: 5, title: "Looks expensive", body: "Got so many compliments. Came well packaged in a nice box, perfect as a gift." },
  ];
  for (const [i, r] of reviewers.entries()) {
    const u = await db.user.upsert({
      where: { email: r.email }, update: {},
      create: { email: r.email, name: r.name, passwordHash: "!disabled-sample-account" },
    });
    for (const s of sample.filter((x) => x.who === i)) {
      const product = await db.product.findUnique({ where: { slug: s.product } });
      if (!product) continue;
      await db.review.upsert({
        where: { productId_userId: { productId: product.id, userId: u.id } }, update: {},
        create: { productId: product.id, userId: u.id, rating: s.rating, title: s.title, body: s.body, verified: true },
      });
    }
  }

  await seedLooks(db);

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
