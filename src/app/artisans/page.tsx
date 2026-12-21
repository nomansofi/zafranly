import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/store-shell";
import { prisma } from "@/lib/prisma";

export default async function ArtisansPage() {
  const artisans = await prisma.artisan.findMany({ where: { published: true, consent: true }, orderBy: { name: "asc" } });
  return <>
    <section className="mx-auto min-h-[65vh] max-w-[1180px] px-5 py-14 md:px-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">The makers</p><h1 className="mt-3 font-serif text-5xl">The hands behind <em className="text-[#8b1738]">every craft</em></h1>
      <div className="relative mt-8 aspect-[2.4/1] overflow-hidden rounded-[24px] bg-[#f1e8dd]">
        <Image src="/images/brand/92b5c7bf-e5c4-4bef-9104-975350b2b1d7.JPG" alt="Kashmiri artisans embroidering and preserving traditional crafts" fill priority sizes="(max-width: 1180px) 100vw, 1180px" className="object-cover"/>
      </div>
      <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{artisans.map((artisan) => <Link key={artisan.id} href={`/artisans/${artisan.slug}`} className="overflow-hidden rounded-2xl bg-white/70">
        <div className="relative aspect-[4/3] bg-[#f1e8dd]">{artisan.photo && <Image src={artisan.photo} alt={artisan.name} fill unoptimized sizes="(max-width:768px) 100vw, 33vw" className="object-cover"/>}</div>
        <div className="p-5"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#536b4d]">{artisan.craft}</p><h2 className="mt-2 font-serif text-2xl">{artisan.name}</h2>{artisan.region && <p className="mt-1 text-xs text-[#25221f]/50">{artisan.region}</p>}<p className="mt-3 text-sm leading-6 text-[#25221f]/65">{artisan.story.slice(0, 150)}</p></div>
      </Link>)}</div>
      {!artisans.length && <p className="mt-8 rounded-xl bg-[#f1e8dd] p-6 text-sm text-[#25221f]/60">Artisan profiles will appear here once they are approved for publication.</p>}
    </section>
    <Footer/>
  </>;
}
