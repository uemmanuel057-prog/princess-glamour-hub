import "server-only";
import { db } from "./db";
import { compareSizes } from "./sizes";

/** One pin on a model: what it points at, and the live product behind it (null if none, missing or archived). */
export type LookPin = {
  n: number;
  label: string;
  at: [number, number];
  crop: [number, number, number, number];
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    compareAt: number | null;
    image: string | null;
    variants: {
      id: string;
      size: string | null;
      color: string | null;
      price: number;
      stock: number;
    }[];
  } | null;
};

export type Look = {
  id: string;
  title: string;
  subtitle: string;
  /** Description of the model photo for screen readers. */
  modelAlt: string;
  image: string;
  width: number;
  height: number;
  pins: LookPin[];
};

/** Photo URL that changes whenever the look is saved, so browsers can cache each version forever. */
export const lookPhotoUrl = (look: { id: string; updatedAt: Date }) => `/api/looks/${look.id}/photo?v=${look.updatedAt.getTime()}`;

/** The active runway looks in order (Admin → Lookbook), each pin joined to its live product (price, sizes, colours, stock). */
export async function getLooks(): Promise<Look[]> {
  const looks = await db.look.findMany({
    where: { isActive: true, photo: { not: null } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      title: true,
      subtitle: true,
      modelAlt: true,
      width: true,
      height: true,
      updatedAt: true,
      pins: {
        orderBy: { n: "asc" },
        select: {
          n: true,
          label: true,
          x: true,
          y: true,
          cropX: true,
          cropY: true,
          cropW: true,
          cropH: true,
          product: {
            select: {
              id: true,
              slug: true,
              name: true,
              price: true,
              compareAt: true,
              images: true,
              status: true,
              variants: {
                where: { isActive: true },
                orderBy: { sku: "asc" },
                select: { id: true, size: true, color: true, price: true, stock: true },
              },
            },
          },
        },
      },
    },
  });

  return looks.map((l) => ({
    id: l.id,
    title: l.title,
    subtitle: l.subtitle,
    modelAlt: l.modelAlt,
    image: lookPhotoUrl(l),
    width: l.width,
    height: l.height,
    pins: l.pins.map((p) => {
      const prod = p.product?.status === "ACTIVE" ? p.product : null;
      return {
        n: p.n,
        label: p.label,
        at: [p.x, p.y],
        crop: [p.cropX, p.cropY, p.cropW, p.cropH],
        product: prod
          ? {
              id: prod.id,
              slug: prod.slug,
              name: prod.name,
              price: prod.price,
              compareAt: prod.compareAt,
              image: prod.images[0] ?? null,
              variants: prod.variants
                .map((v) => ({ ...v, price: v.price ?? prod.price }))
                .sort((a, b) => compareSizes(a.size ?? "", b.size ?? "")),
            }
          : null,
      };
    }),
  }));
}
