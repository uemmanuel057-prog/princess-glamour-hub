import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { site } from "@/lib/site";
import { AccountButton, HeaderActions, MobileMenu, SearchButton } from "./header-client";
import { NAV } from "./nav";

async function AccountLinks() {
  const user = await getCurrentUser();
  const href = user ? (user.role === "ADMIN" ? "/admin" : "/account") : "/login";
  const label = user ? (user.role === "ADMIN" ? "Admin" : "My account") : "Sign in";
  return (
    <>
      <AccountButton href={href} label={label} />
      <MobileMenu accountHref={href} accountLabel={label} />
    </>
  );
}

const MESSAGES = [
  "Nationwide delivery from Bayelsa & Aba",
  "Pay by card, bank transfer or WhatsApp",
  "Reseller pricing for young entrepreneurs",
  "New drops every week",
];

/** One-line scrolling strip. The list is rendered twice so the loop is seamless; screen readers get it once. */
function Announcements() {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {MESSAGES.map((m) => (
        <li key={m} className="flex items-center whitespace-nowrap px-6">
          <span className="mr-6 text-[0.6rem]" aria-hidden>✦</span>
          {m}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden bg-gold py-2 text-[0.72rem] font-medium tracking-[0.06em] text-black">
      <div className="animate-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40">
      <Announcements />
      <div className="border-b border-line bg-black/75 backdrop-blur-xl backdrop-saturate-150">
        <div className="container-x flex h-[4.5rem] items-center gap-4">
          <Link href="/" className="relative mr-auto block h-10 w-[150px] shrink-0 md:w-[180px] lg:mr-0" aria-label={`${site.name} home`}>
            <Image src="/brand/logo-horizontal.png" alt={site.name} fill priority sizes="180px" className="object-contain object-left" />
          </Link>
          <nav className="mx-auto hidden items-center gap-7 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-[0.82rem] tracking-[0.06em] text-ivory/85 transition hover:text-gold">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-0.5">
            <SearchButton />
            <HeaderActions />
            <Suspense fallback={<span className="inline-block h-9 w-9" />}>
              <AccountLinks />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
