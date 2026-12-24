import { Suspense } from "react";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { Header } from "@/components/layout/header";
import { MobileTabBar } from "@/components/layout/header-client";
import { Footer, WhatsAppFloat } from "@/components/layout/footer";
import { CartDrawer, Toast, WishlistDrawer } from "@/components/store/drawers";
import { DarkZone } from "@/components/ui/zones";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      {/* The black-and-gold frame always uses dark tokens; drawers below follow the phone or PC setting. */}
      <DarkZone>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <div className="h-[var(--tabbar-h)] bg-black lg:hidden" aria-hidden />
        <WhatsAppFloat />
        <Suspense fallback={null}>
          <MobileTabBar />
        </Suspense>
      </DarkZone>
      <CartDrawer />
      <WishlistDrawer />
      <Toast />
      <ToastViewport />
    </>
  );
}
