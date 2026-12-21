import { InformationPage } from "@/components/information-page";

export default function ShippingPolicyPage() {
  return <InformationPage eyebrow="Delivery information" title="Shipping policy" intro="Delivery information for your Zafranly order." sections={[
    { heading: "Shipping charges", paragraphs: ["Shipping is currently included in the total shown at checkout. If this changes, the applicable amount will be shown before you place an order."] },
    { heading: "Delivery updates", paragraphs: ["After placing an order, use the order number and checkout email on the Track Order page. Once a courier and tracking number are added, they will appear there.", "Delivery timing and serviceability can vary by destination. Contact us with your order number if you need help with an update."] },
  ]}/>;
}
