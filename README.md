# Princess Glamour Hub: online store

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · PostgreSQL/Supabase · Prisma 7 · Paystack + Moniepoint.

## Folder structure
```
prisma/            schema.prisma, migrations/, seed.ts (categories, 22 products, zones, promos, admin)
src/app/(store)/   storefront: home, shop, product/[slug], sale, checkout, checkout/return,
                   orders/[reference], track, account, login/register, about, locations, delivery,
                   returns, policies, wholesale
src/app/admin/     dashboard (sales today/7d/30d, net profit, order pipeline, to-do counts, low stock,
                   best sellers, latest stock changes), orders (+ transfer confirmation),
                   finances (sales, cost of goods, gross/net profit, expenses, payment-method and
                   state breakdowns, stock value, CSV export), products & variants (with cost price),
                   inventory (−/+ buttons, add/remove many with a reason, stock-take) + stock history,
                   categories, banners, promo codes, reseller enquiries
src/app/api/       cart, wishlist, checkout (+quote), payments/[provider]/initialize,
                   webhooks/paystack, webhooks/moniepoint, webhooks/moniepoint-transfer,
                   orders/[reference]/receipt, admin/proofs/[id], shipping, reorder
src/lib/           db, auth, pricing (server-side totals), orders (confirmPayment = idempotent),
                   payments/ (PaymentProvider strategy: paystack, moniepoint gateway, transfer)
src/components/    store UI (cart/wishlist drawers, quick view, gallery zoom, filters), layout
```

## Setup
1. `npm install` (runs `prisma generate`).
2. Copy `.env.example` to `.env` and fill it in (Supabase URLs, `AUTH_SECRET`, admin email/password, WhatsApp number).
3. `npm run db:deploy` (apply migrations), then `npm run db:seed`.
4. `npm run dev`, open http://localhost:3000, and sign in at `/login` with the seeded admin to reach `/admin`.
5. Display font: put licensed `godber.woff2` in `public/fonts/` (Cormorant Garamond is the fallback until then).

Deploy to Vercel: import the `store` folder, add the same env vars, build command `npm run build`, then run `npm run db:deploy` against production once.

## Testing checklist
**Paystack (test mode)**
- [ ] Put `sk_test_…` / `pk_test_…` in `.env`. Paystack appears at checkout only when the secret key is set.
- [ ] Expose your local server: `npx ngrok http 3000` (or `cloudflared tunnel --url http://localhost:3000`). Set `NEXT_PUBLIC_SITE_URL` to the tunnel URL and restart.
- [ ] Paystack Dashboard → Settings → API Keys & Webhooks → Test webhook URL: `<tunnel>/api/webhooks/paystack`.
- [ ] Place an order and pay with Paystack's test card (see Paystack docs "Test payments"). You should return to the order page showing **Paid**.
- [ ] In Admin, check the order is Paid, stock went down and the promo `usedCount` went up.
- [ ] Idempotency: resend the webhook from the Paystack dashboard. Stock must NOT drop again (response `duplicate_event` / `already_processed`).
- [ ] Bad signature: `curl -X POST <tunnel>/api/webhooks/paystack -d '{}'` should return 401.

**Moniepoint gateway (Monnify)**
- [ ] Add `MONNIFY_API_KEY`, `MONNIFY_SECRET_KEY` and `MONNIFY_CONTRACT_CODE` (sandbox). Set the webhook URL to `<tunnel>/api/webhooks/moniepoint`.
- [ ] Pay a test order, confirm it shows Paid, then replay the webhook and confirm there's no double stock deduction.
- [ ] Confirm the endpoint paths in `src/lib/payments/moniepoint.ts` against your Monnify account's docs before going live.

**Moniepoint transfer fallback** (works with no gateway keys)
- [ ] Set `MONIEPOINT_TRANSFER_ACCOUNT_NUMBER`. Choose "Bank transfer" at checkout and check the account details, the copy buttons and the PGH- reference.
- [ ] Upload a receipt on the order page. In Admin → Orders it shows ⚠ and "receipt ✓", and the receipt opens.
- [ ] Click "Confirm payment received": the order is Paid and stock goes down. Clicking again does nothing.
- [ ] Optional automation: set `MONIEPOINT_TRANSFER_WEBHOOK_SECRET` and POST a signed payload (format in `api/webhooks/moniepoint-transfer/route.ts`).

**WhatsApp deep links**
- [ ] On the product page, "Order on WhatsApp" opens chat 2349018166066 with the product, option, quantity, price and link.
- [ ] Cart drawer and checkout open WhatsApp with every line, the subtotal and the note.
- [ ] Change the number via `NEXT_PUBLIC_WHATSAPP_NUMBER` and rebuild.

**Admin: stock & finances**
- [ ] Inventory: tap + and − on a variant, then use More… → Add many / Remove many / Stock-take. Each change shows in Inventory → Stock history with who did it.
- [ ] Removing more than is in stock is refused (stock never goes negative).
- [ ] Products → edit: set a cost price. New orders copy it, so Finances shows real profit.
- [ ] Finances: switch periods, add and delete an expense (net profit updates), download the CSV.

**General**
- [ ] Guest bag is kept after reload. After signing in, the bag and wishlist merge, and they persist on another device.
- [ ] Order status: Admin moves Paid → Processing → Dispatched → Delivered, and the customer order page updates on its own.
- [ ] `/track` finds an order using its reference and email.

## Known gaps / before launch
- Local database: `npx prisma dev` allows one connection at a time, so `.env` sets `DATABASE_POOL_MAX=1`. Leave it unset (default 10) on Supabase/Vercel.
- Orders placed before a product had a cost price count as ₦0 cost in profit.
- No email notifications or email verification yet (guest orders are deliberately not linked to accounts by email).
- Sign-in throttling is in-memory per server instance. Use a shared store (e.g. Upstash) on Vercel.
- Admin product images are URLs (upload to Supabase Storage and paste the public URL).
- The wholesale and review forms have no captcha/rate limit.
- Have the policy pages reviewed.
