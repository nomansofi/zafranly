import Image from "next/image";
import { notFound } from "next/navigation";
import { Footer } from "@/components/store-shell";
import { prisma } from "@/lib/prisma";
import { storyImage } from "@/lib/product-images";

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = await prisma.story.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!story) notFound();
  return <>
    <article className="mx-auto max-w-[900px] px-5 py-12 md:px-8 md:py-16">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">{story.type}</p><h1 className="mt-3 font-serif text-4xl leading-tight sm:text-6xl">{story.title}</h1>
      {story.excerpt && <p className="mt-5 text-lg leading-7 text-[#25221f]/70">{story.excerpt}</p>}
      {story.author && <p className="mt-4 text-xs text-[#25221f]/50">By {story.author}</p>}
      <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl bg-[#f1e8dd]"><Image src={story.coverImage || storyImage(story.slug, story.title)} alt={story.title} fill unoptimized sizes="100vw" className="object-cover"/></div>
      <div className="mt-8 whitespace-pre-line text-base leading-8 text-[#25221f]/80">{story.content.replace(/<[^>]*>/g, "")}</div>
    </article>
    <Footer/>
  </>;
}
