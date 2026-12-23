/* =========================================================
   PRINCESS GLAMOUR HUB — PRODUCT CATALOGUE
   ---------------------------------------------------------
   HOW TO ADD A PRODUCT: copy one { ... } block, paste it,
   change the details, and save. That's all.

   id          unique, lowercase, no spaces (used in the link)
   name        product name
   category    one of: tops, jeans-trousers, gowns, bags, shoes, accessories
   price       price in Naira, numbers only (no commas)
   oldPrice    original price if on sale, otherwise null
   images      list of photos in assets/img/products/ ([] = "photo coming soon")
   description short, helpful description
   sizes       list of sizes, or [] if not needed
   colors      list of colours, or [] if not needed
   inStock     true or false
   isNew       true shows it under New Arrivals
   featured    true shows it on the Home page
   added       date added (YYYY-MM-DD) — newest shows first
   ========================================================= */
window.PGH_CATEGORIES = [
  { id: "tops",           name: "Tops",              image: "assets/img/products/tee-black.jpg" },
  { id: "jeans-trousers", name: "Jeans & Trousers",  image: "assets/img/products/joggers-pair.jpg" },
  { id: "gowns",          name: "Gowns",             image: "" },
  { id: "bags",           name: "Bags",              image: "assets/img/products/handbag-grey.jpg" },
  { id: "shoes",          name: "Shoes",             image: "assets/img/products/sneakers-white.jpg" },
  { id: "accessories",    name: "Accessories",       image: "assets/img/products/watch-black.jpg" }
];

window.PGH_PRODUCTS = [
  {
    id: "crown-logo-tee",
    name: "Crown Logo Tee — Black",
    category: "tops",
    price: 12000,
    oldPrice: null,
    images: ["assets/img/products/tee-black.jpg"],
    description: "Soft, breathable cotton tee finished with our signature gold crown print. An everyday essential that still says ‘glam’.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black"],
    inStock: true, isNew: true, featured: true, added: "2026-12-15"
  },
  {
    id: "signature-hoodie",
    name: "Signature Hoodie",
    category: "tops",
    price: 25000,
    oldPrice: null,
    images: ["assets/img/products/hoodie-front.jpg"],
    description: "Heavyweight pullover hoodie with a gold front logo and crown emblem on the hood. Cosy, structured and made to be seen.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black"],
    inStock: true, isNew: false, featured: true, added: "2026-11-20"
  },
  {
    id: "golden-hour-sweatshirt",
    name: "Golden Hour Sweatshirt",
    category: "tops",
    price: 17500,
    oldPrice: 20000,
    images: ["assets/img/products/sweatshirt-yellow.jpg"],
    description: "Bright, confident crewneck sweatshirt with a black crown badge on the chest. Pair with black joggers for the full golden look.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Gold"],
    inStock: true, isNew: false, featured: false, added: "2026-10-30"
  },
  {
    id: "crown-track-jacket",
    name: "Crown Track Jacket",
    category: "tops",
    price: 30000,
    oldPrice: null,
    images: ["assets/img/products/jacket-track.jpg"],
    description: "Clean zip-up bomber-style track jacket with a bold gold crown sweep at the hem. Smart enough for a night out.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black"],
    inStock: true, isNew: true, featured: true, added: "2026-12-18"
  },
  {
    id: "crown-joggers",
    name: "Crown Joggers",
    category: "jeans-trousers",
    price: 15000,
    oldPrice: null,
    images: ["assets/img/products/joggers-sneakers.jpg"],
    description: "Relaxed-fit joggers with elastic cuffs, drawstring waist and the gold crown on the thigh. Comfort that still looks premium.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black"],
    inStock: true, isNew: false, featured: true, added: "2026-11-05"
  },
  {
    id: "essential-joggers",
    name: "Essential Joggers",
    category: "jeans-trousers",
    price: 13500,
    oldPrice: 15000,
    images: ["assets/img/products/joggers-pair.jpg"],
    description: "Our best-selling everyday joggers in two easy colours. Soft fleece, tapered leg, side pockets.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Grey", "Black"],
    inStock: true, isNew: false, featured: false, added: "2026-10-12"
  },
  {
    id: "wide-leg-jeans",
    name: "High-Waist Wide-Leg Jeans",
    category: "jeans-trousers",
    price: 18000,
    oldPrice: null,
    images: [],
    description: "Flattering high-waist denim with a full wide leg. Dresses up with heels or down with sneakers.",
    sizes: ["26", "28", "30", "32", "34"],
    colors: ["Dark Blue"],
    inStock: true, isNew: true, featured: false, added: "2026-12-10"
  },
  {
    id: "midnight-satin-gown",
    name: "Midnight Satin Gown",
    category: "gowns",
    price: 45000,
    oldPrice: null,
    images: [],
    description: "Floor-length satin gown with a fluid drape and elegant neckline. Made for dinners, weddings and red-carpet moments.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "Champagne"],
    inStock: true, isNew: true, featured: false, added: "2026-12-12"
  },
  {
    id: "dome-handbag",
    name: "Structured Dome Handbag — Taupe",
    category: "bags",
    price: 38000,
    oldPrice: null,
    images: ["assets/img/products/handbag-grey.jpg"],
    description: "Structured top-handle handbag in soft taupe with gold-tone hardware and a detachable strap. Classic, polished, timeless.",
    sizes: [],
    colors: ["Taupe"],
    inStock: true, isNew: false, featured: true, added: "2026-11-25"
  },
  {
    id: "emerald-crown-backpack",
    name: "Emerald Crown Backpack",
    category: "bags",
    price: 18000,
    oldPrice: null,
    images: ["assets/img/products/backpack.jpg"],
    description: "Roomy everyday backpack in deep emerald with gold branding. Front zip pocket and padded straps — perfect for students on the move.",
    sizes: [],
    colors: ["Emerald"],
    inStock: true, isNew: true, featured: false, added: "2026-12-05"
  },
  {
    id: "crown-court-sneakers",
    name: "Crown Court Sneakers",
    category: "shoes",
    price: 28000,
    oldPrice: null,
    images: ["assets/img/products/sneakers-white.jpg"],
    description: "Crisp white low-top sneakers with the crown emblem on the side. Goes with everything in your wardrobe.",
    sizes: ["38", "39", "40", "41", "42", "43", "44", "45"],
    colors: ["White"],
    inStock: true, isNew: true, featured: true, added: "2026-12-20"
  },
  {
    id: "crown-face-cap",
    name: "Crown Face Cap",
    category: "accessories",
    price: 6500,
    oldPrice: 8000,
    images: ["assets/img/products/cap-black.jpg"],
    description: "Black six-panel cap with gold embroidered logo and crown detail on the brim. Adjustable back strap.",
    sizes: [],
    colors: ["Black"],
    inStock: true, isNew: false, featured: false, added: "2026-10-01"
  },
  {
    id: "midnight-gold-watch",
    name: "Midnight Gold Wristwatch",
    category: "accessories",
    price: 35000,
    oldPrice: null,
    images: ["assets/img/products/watch-black.jpg"],
    description: "Matte black stainless-steel watch with gold hands and markers. A statement piece for every occasion.",
    sizes: [],
    colors: ["Black / Gold"],
    inStock: true, isNew: false, featured: true, added: "2026-11-15"
  },
  {
    id: "rose-gold-solitaire-ring",
    name: "Rose Gold Solitaire Ring",
    category: "accessories",
    price: 22000,
    oldPrice: null,
    images: ["assets/img/products/ring.jpg"],
    description: "Sparkling solitaire-style stone on an engraved rose-gold-tone band. Comes in a gift box — ready to impress.",
    sizes: ["6", "7", "8", "9"],
    colors: ["Rose Gold"],
    inStock: true, isNew: true, featured: false, added: "2026-12-08"
  },
  {
    id: "gold-bangle-stack",
    name: "Gold Bangle Stack",
    category: "accessories",
    price: 15000,
    oldPrice: 18000,
    images: ["assets/img/products/bangles-gold.jpg"],
    description: "A set of gold-tone bangles and cuffs with stone and enamel details. Stack them up or wear one alone.",
    sizes: [],
    colors: ["Gold"],
    inStock: true, isNew: false, featured: false, added: "2026-11-01"
  },
  {
    id: "classic-black-frames",
    name: "Classic Black Frames",
    category: "accessories",
    price: 9500,
    oldPrice: null,
    images: ["assets/img/products/eyeglasses.jpg"],
    description: "Glossy black fashion frames with a subtle gold crown on the lens. Clean, smart and confident.",
    sizes: [],
    colors: ["Black"],
    inStock: true, isNew: false, featured: false, added: "2026-10-20"
  },
  {
    id: "gold-stripe-scarf",
    name: "Gold Stripe Scarf",
    category: "accessories",
    price: 7500,
    oldPrice: null,
    images: ["assets/img/products/scarf.jpg"],
    description: "Soft knit scarf in gold and bronze stripes with fringed ends and crown detail.",
    sizes: [],
    colors: ["Gold / Bronze"],
    inStock: false, isNew: false, featured: false, added: "2026-09-15"
  }
];
