import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { Footer } from "@/components/store-shell";
import { getCustomerSession } from "@/lib/customer-auth";

export default async function CheckoutPage() {
  const customer = await getCustomerSession();
  if (!customer) redirect("/account?next=%2Fcheckout");
  return <><section className="mx-auto min-h-[70vh] max-w-[1180px] px-5 py-14 md:px-8"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Secure checkout</p><h1 className="mt-3 mb-8 font-serif text-5xl">Checkout</h1><CheckoutForm customer={{ name: customer.name, email: customer.email }}/></section><Footer/></>;
}
