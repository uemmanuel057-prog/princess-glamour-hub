import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-black px-6 text-center text-ivory">
      <div>
        <Image src="/brand/logo-icon.png" alt="" width={72} height={72} className="mx-auto mb-6" />
        <p className="eyebrow mb-3">404</p>
        <h1 className="text-5xl">This page has left the runway</h1>
        <p className="mx-auto mt-4 max-w-md text-ivory/70">It may have sold out or moved. Let&apos;s find you something golden.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn btn-gold">Shop the collection</Link>
          <Link href="/" className="btn btn-outline">Home</Link>
        </div>
      </div>
    </div>
  );
}
