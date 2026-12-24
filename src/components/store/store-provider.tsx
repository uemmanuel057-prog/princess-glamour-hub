"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantLabel: string | null;
  image: string | null;
  unitPrice: number; // kobo, display only: checkout re-prices on the server
  quantity: number;
  maxStock: number;
};

export type WishItem = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  price: number;
};

type Drawer = "cart" | "wishlist" | null;

type StoreCtx = {
  ready: boolean;
  signedIn: boolean;
  cart: CartLine[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (line: CartLine) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  wishlist: WishItem[];
  isWished: (productId: string) => boolean;
  toggleWish: (item: WishItem) => void;
  drawer: Drawer;
  openDrawer: (d: Drawer) => void;
  toast: string | null;
  notify: (msg: string) => void;
};

const Ctx = createContext<StoreCtx | null>(null);

const CART_KEY = "pgh_cart_v1";
const WISH_KEY = "pgh_wishlist_v1";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Cart + wishlist state.
 * Guests: stored in localStorage.
 * Signed in: local items are merged into the account on first load, then every change is saved
 * to the server (debounced), so the bag follows the customer across devices.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<WishItem[]>([]);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [toast, setToast] = useState<string | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initial load + merge with the account.
  useEffect(() => {
    const localCart = load<CartLine[]>(CART_KEY, []);
    const localWish = load<WishItem[]>(WISH_KEY, []);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from localStorage
    setCart(localCart);
    setWishlist(localWish);

    (async () => {
      try {
        const [c, w] = await Promise.all([
          fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: localCart.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) }),
          }),
          fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productIds: localWish.map((w) => w.productId) }),
          }),
        ]);
        const cj = c.ok ? ((await c.json()) as { lines?: CartLine[]; signedIn?: false }) : null;
        const wj = w.ok ? ((await w.json()) as { items?: WishItem[]; signedIn?: false }) : null;
        if (cj?.lines && wj?.items) {
          setSignedIn(true);
          setCart(cj.lines);
          setWishlist(wj.items);
        } else {
          setSignedIn(false);
        }
      } catch {
        // offline: keep local state
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Persist locally and (if signed in) to the server.
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
    if (!signedIn) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      void fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) }),
      });
      void fetch("/api/wishlist", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: wishlist.map((w) => w.productId) }),
      });
    }, 600);
  }, [cart, wishlist, ready, signedIn]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const addToCart = useCallback((line: CartLine) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.variantId === line.variantId);
      if (existing) {
        return prev.map((l) =>
          l.variantId === line.variantId
            ? { ...l, quantity: Math.min(l.quantity + line.quantity, line.maxStock), maxStock: line.maxStock, unitPrice: line.unitPrice }
            : l,
        );
      }
      return [...prev, { ...line, quantity: Math.min(line.quantity, line.maxStock) }];
    });
  }, []);

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(0, Math.min(quantity, l.maxStock)) } : l))
        .filter((l) => l.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((l) => l.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const isWished = useCallback((id: string) => wishlist.some((w) => w.productId === id), [wishlist]);

  const toggleWish = useCallback(
    (item: WishItem) => {
      const had = wishlist.some((w) => w.productId === item.productId);
      setWishlist((prev) => (had ? prev.filter((w) => w.productId !== item.productId) : [...prev, item]));
      notify(had ? "Removed from your wishlist" : "Saved to your wishlist");
    },
    [wishlist, notify],
  );

  const value = useMemo<StoreCtx>(
    () => ({
      ready,
      signedIn,
      cart,
      cartCount: cart.reduce((n, l) => n + l.quantity, 0),
      cartSubtotal: cart.reduce((n, l) => n + l.quantity * l.unitPrice, 0),
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
      wishlist,
      isWished,
      toggleWish,
      drawer,
      openDrawer: setDrawer,
      toast,
      notify,
    }),
    [ready, signedIn, cart, wishlist, drawer, toast, addToCart, setQuantity, removeFromCart, clearCart, isWished, toggleWish, notify],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
