# Runway lookbook

The homepage runway shows the models from **Admin → Lookbook**. It turns slowly on its own and stops when a shopper
hovers it, touches or drags it, uses the keyboard on it, or presses the pause button. It starts again a few seconds
after they let go. It doesn't move at all for people who have turned on Reduce Motion.
Tap the model in front to show numbered pins on each piece. Tap a pin for size, colour, stock, **Add to bag**,
**Order on WhatsApp** and **Shop full look**. Price, sizes, colours and stock come live from the product
(Admin → Products), so the runway always matches checkout.

## Changing a look (Admin → Lookbook)

- **Photo:** a full-length PNG or WebP with the background removed, like the launch photos (1500 × 2000, model
  centred, feet near the bottom). The site crops it to a 1:2 frame and stores it in the database. A photo with a
  white or solid background is refused.
- **Pins:** press the target button on a pin, then click the photo where it should sit. Choose the product, or
  "Not in the shop" for a piece customers should ask about on WhatsApp. The close-up size sets how much of the photo
  the shopper sees when they open the pin.
- **Order:** lower numbers walk first. Untick **Show on the runway** to hide a look without deleting it.
- After you replace a photo, check that the pins still sit on the right pieces.

## Launch looks

The six launch photos are in `content/lookbook/`, and their pins are in `prisma/looks-seed.ts`.
`npm run db:seed` adds them when there are no looks yet. `npm run looks:import` **replaces every look** with them.

`content/looks.json`, `public/lookbook/*.svg` and `scripts/*-looks.mjs` belong to the old file-based runway and are
no longer used.
