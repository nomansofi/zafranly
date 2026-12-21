import { InformationPage } from "@/components/information-page";

export default function ReturnsRefundsPage() {
  return <InformationPage eyebrow="Order support" title="Returns and refunds" intro="If there is a problem with an order, contact Zafranly so the team can review the details and advise on next steps." sections={[
    { heading: "Report an order issue", paragraphs: ["Please include your order number, the product name and a clear description of the issue. Photos can help the team understand damage or a difference from the listing.", "Contact us promptly after delivery. The team will review the order details and confirm whether a return, replacement or refund can be arranged."] },
    { heading: "Refund updates", paragraphs: ["Any approved refund will be handled by the Zafranly team and its status can be checked using the order tracking page or by contacting support.", "Online payments are not currently available, so refunds for online transactions are not yet supported."] },
  ]}/>;
}
