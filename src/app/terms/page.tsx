import { InformationPage } from "@/components/information-page";

export default function TermsPage() {
  return <InformationPage eyebrow="Using this store" title="Terms and conditions" intro="These terms describe the current online shopping experience provided by Zafranly." sections={[
    { heading: "Product details and availability", paragraphs: ["Product details, images, prices and stock are shown on the relevant product page and may change as the store is updated. An item in your cart is not reserved; stock is checked again when an order is placed.", "If an item becomes unavailable before an order is accepted, the team will contact you about the next steps."] },
    { heading: "Orders and payment", paragraphs: ["Orders are placed through the checkout form and are subject to product availability. Cash on delivery is currently available; payment is due to the courier when the order is delivered.", "The total shown before placing the order is the amount recorded for that order. Shipping is currently included."] },
    { heading: "Help with an order", paragraphs: ["Use the order tracking page or contact Zafranly with your order number if you need assistance with an order, delivery or return request."] },
  ]}/>;
}
