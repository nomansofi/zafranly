import { ContactForm } from "@/components/contact-form";
import { Footer } from "@/components/store-shell";
import { prisma } from "@/lib/prisma";

export default async function ContactPage() {
  const settings = await prisma.siteSetting.findMany({ where: { key: { in: ["contactEmail", "contactPhone", "whatsapp"] } } });
  const contact = Object.fromEntries(settings.map(({ key, value }) => [key, value])) as Record<string, string>;
  return <><section className="mx-auto grid min-h-[70vh] max-w-[1180px] gap-10 px-5 py-14 md:grid-cols-[.8fr_1.2fr] md:px-8"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">We’re here to help</p><h1 className="mt-3 font-serif text-5xl">Contact us</h1><p className="mt-5 leading-7 text-[#25221f]/65">Questions about an order, a product, or the people behind it? Send us a message and our team will get back to you.</p><div className="mt-7 space-y-3 text-sm">{contact.contactEmail && <p><span className="font-semibold">Email:</span> <a className="underline" href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a></p>}{contact.contactPhone && <p><span className="font-semibold">Phone:</span> <a className="underline" href={`tel:${contact.contactPhone}`}>{contact.contactPhone}</a></p>}{contact.whatsapp && <p><a className="font-semibold text-[#8b1738] underline" href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">Message us on WhatsApp</a></p>}</div></div><ContactForm/></section><Footer/></>;
}
