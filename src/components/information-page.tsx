import Link from "next/link";
import { Footer } from "@/components/store-shell";

type InformationSection = { heading: string; paragraphs: string[] };

export function InformationPage({ eyebrow, title, intro, sections }: { eyebrow: string; title: string; intro: string; sections: InformationSection[] }) {
  return <>
    <article className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-14 md:px-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-5 max-w-3xl text-base leading-7 text-[#25221f]/70">{intro}</p>
      <div className="mt-9 space-y-8">{sections.map((section) => <section key={section.heading}><h2 className="font-serif text-2xl">{section.heading}</h2><div className="mt-3 space-y-3 text-sm leading-7 text-[#25221f]/70">{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div></section>)}</div>
      <div className="mt-10 flex flex-wrap gap-3"><Link href="/shop" className="rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase text-white">Shop products</Link><Link href="/contact" className="rounded-full border border-[#d9a441]/60 px-6 py-3 text-xs font-bold uppercase">Contact us</Link></div>
    </article>
    <Footer/>
  </>;
}
