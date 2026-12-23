# Princess Glamour Hub — Website

A fast, mobile-friendly black-and-gold fashion store with **WhatsApp ordering**.
It is plain HTML, CSS and JavaScript: no database, no monthly server fee. It can be hosted free on Netlify or GitHub Pages.

## Pages
| Page | File |
|---|---|
| Home | `index.html` |
| Shop / catalogue (category filters, search, sort, New In, On Sale) | `shop.html` |
| Product details (sizes, colours, quantity, Order on WhatsApp) | `product.html?id=...` |
| Sales & promotions | `sales.html` |
| About us | `about.html` |
| Contact | `contact.html` |
| Delivery, payment & returns | `delivery.html` |

## How ordering works
1. **Order on WhatsApp** opens a WhatsApp chat with the product name, price, size, colour and link already typed in.
2. **Order bag**: customers can add several items, then send the whole order (with name, phone and address) in one WhatsApp message.

The bag is built so that a real checkout with online payment (Paystack/Flutterwave) can be added later without a redesign.

## Everyday updates (no coding needed)
### Change phone, WhatsApp, socials, promotions → `assets/js/config.js`
- `whatsappNumber`: digits only, starting with 234 (0901 816 6066 → `2349018166066`)
- `socials`: paste the Instagram / TikTok / Facebook links
- `promotions`: the offers shown on the Sales page and the Home page

### Add, edit or remove products → `assets/js/products.js`
1. Put the photo in `assets/img/products/` (square JPG, about 900×900 px, under 200 KB).
2. Copy any product block `{ ... },`, paste it, and change the details.
3. Set `oldPrice` to show a sale price, `isNew: true` for New Arrivals, `featured: true` for the Home page, and `inStock: false` when it sells out.

To edit on GitHub: open the file → pencil icon → edit → **Commit changes**. Netlify or GitHub Pages updates the live site in about a minute.

## Before launch: checklist for the owner
- [ ] Confirm which number is the WhatsApp line (currently 0901 816 6066)
- [ ] Add Instagram, TikTok and Facebook links (currently shown as "coming soon")
- [ ] Replace the sample products, prices and mock-up photos with real stock photos
- [ ] Review the wording for delivery times, payment and returns in `delivery.html` (it is a draft)
- [ ] Confirm business hours in `contact.html`
- [ ] Buy the domain, then update `siteUrl` in `config.js`, the URLs in `sitemap.xml` and `robots.txt`, and the canonical tags

## Hosting (free)
- **Netlify:** Add new site → Import from GitHub → choose this repo → Deploy. No build settings are needed.
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main` / root.
