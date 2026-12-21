import { InformationPage } from "@/components/information-page";

export default function PrivacyPage() {
  return <InformationPage eyebrow="Your information" title="Privacy policy" intro="This page explains the information used to provide the current Zafranly storefront and order services." sections={[
    { heading: "Information you provide", paragraphs: ["When you place an order, Zafranly stores your contact and delivery details with the order so it can be fulfilled and supported. Account holders can also view their order history.", "For UPI QR orders, a payment screenshot you upload is stored privately and made available to store administrators for payment verification. If you also share a screenshot through WhatsApp, that message is handled by WhatsApp and the store team.", "If you send a message through the contact form, your name, email and message are stored so the team can reply."] },
    { heading: "Account security", paragraphs: ["Account passwords are stored as password hashes rather than readable passwords. Session cookies are HTTP-only and are used to keep you signed in.", "The shopping cart and wishlist are stored in your browser. Clearing site data in your browser removes that locally saved information."] },
    { heading: "Questions or requests", paragraphs: ["Contact Zafranly through the contact page if you have a privacy question or want help with the information associated with your account or order."] },
  ]}/>;
}
