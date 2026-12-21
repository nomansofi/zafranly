import Image from "next/image";
import { notFound } from "next/navigation";
import { Footer } from "@/components/store-shell";
import { prisma } from "@/lib/prisma";

export default async function ArtisanPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artisan = await prisma.artisan.findFirst({ where: { slug, published: true, consent: true } });
  if (!artisan) notFound();
  let gallery: string[] = [];
  try { gallery = JSON.parse(artisan.gallery) as string[]; } catch { gallery = []; }
  return <>
    <article className="mx-auto grid max-w-[1100px] gap-8 px-5 py-12 md:grid-cols-2 md:items-center md:px-8 md:py-16">
      <div className="relative min-h-[320px] overflow-hidden rounded-[24px] bg-[#f1e8dd] sm:min-h-[480px]">{artisan.photo && <Image src={artisan.photo} alt={artisan.name} fill unoptimized sizes="50vw" className="object-cover"/>}</div>
      <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">{artisan.craft}</p><h1 className="mt-3 font-serif text-5xl">{artisan.name}</h1>{artisan.region && <p className="mt-3 text-sm text-[#25221f]/55">{artisan.region}</p>}<p className="mt-7 whitespace-pre-line text-base leading-8 text-[#25221f]/75">{artisan.story}</p></div>
      {gallery.map((image, index) => <div key={image} className="relative aspect-square overflow-hidden rounded-2xl bg-[#f1e8dd]"><Image src={image} alt={`${artisan.name} craft photo ${index + 1}`} fill unoptimized sizes="50vw" className="object-cover"/></div>)}
    </article>
    <Footer/>
  </>;
}
