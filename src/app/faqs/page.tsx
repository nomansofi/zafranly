import Link from "next/link";
import { Footer } from "@/components/store-shell";

const questions = [
  ["How do I place an order?", <>Browse the <Link className="underline" href="/shop">shop</Link>, add products to your bag, and complete the delivery form. You can order as a guest or create an account.</>],
  ["Which payment methods are available?", <>Cash on delivery is currently available. Pay the courier when your order arrives.</>],
  ["How can I check my order status?", <>Use the <Link className="underline" href="/track-order">order tracking page</Link> with your order number and the email address used at checkout. Signed-in customers can also find their orders in their account.</>],
  ["Can I change or cancel an order?", <>Contact us as soon as possible with your order number. We’ll confirm whether the order can still be changed or cancelled based on its current status.</>],
  ["How do I learn about product origin?", <>Read the product description and origin details on each product page. Only origins marked as verified by the store are labelled as verified.</>],
  ["How do I contact Zafranly?", <>Use the <Link className="underline" href="/contact">contact form</Link> or the contact details listed there.</>],
];

export default function FaqsPage() {
  return <><section className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-14 md:px-8"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Help center</p><h1 className="mt-3 font-serif text-5xl">Frequently asked questions</h1><p className="mt-4 leading-7 text-[#25221f]/65">Quick answers about shopping, payment and orders.</p><div className="mt-8 divide-y divide-[#d9a441]/35 rounded-2xl bg-white/70 px-5">{questions.map(([question, answer]) => <details key={question as string} className="py-5"><summary className="cursor-pointer font-serif text-lg">{question}</summary><p className="mt-3 text-sm leading-7 text-[#25221f]/70">{answer}</p></details>)}</div></section><Footer/></>;
}
