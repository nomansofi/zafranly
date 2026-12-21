import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/store-shell";
import { prisma } from "@/lib/prisma";
import { storyImage } from "@/lib/product-images";

export default async function StoriesPage() {
  const stories = await prisma.story.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } });
  return <>
    <section className="mx-auto min-h-[65vh] max-w-[1180px] px-5 py-14 md:px-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Zafranly journal</p><h1 className="mt-3 font-serif text-5xl">Stories from <em className="text-[#8b1738]">Kashmir</em></h1>
      <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stories.map((story) => <Link key={story.id} href={`/stories/${story.slug}`} className="overflow-hidden rounded-2xl bg-white/70">
          <div className="relative aspect-[4/3] bg-[#f1e8dd]"><Image src={story.coverImage || storyImage(story.slug, story.title)} alt={story.title} fill unoptimized sizes="(max-width:768px) 100vw, 33vw" className="object-cover"/></div>
          <div className="p-5"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#536b4d]">{story.type}</p><h2 className="mt-2 font-serif text-2xl">{story.title}</h2><p className="mt-2 text-sm leading-6 text-[#25221f]/60">{story.excerpt || story.content.slice(0, 150)}</p></div>
        </Link>)}
      </div>
      {!stories.length && <p className="mt-8 rounded-xl bg-[#f1e8dd] p-6 text-sm text-[#25221f]/60">Stories will appear here as they are published.</p>}
    </section>
    <Footer/>
  </>;
}
