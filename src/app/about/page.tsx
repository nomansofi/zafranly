import Image from "next/image";
import { InformationPage } from "@/components/information-page";

export default function AboutPage() {
  return <>
    <section className="mx-auto max-w-[1180px] px-5 pt-8 md:px-8" aria-label="What is Zafranly">
      <div className="relative aspect-[2.4/1] overflow-hidden rounded-[24px] bg-[#f1e8dd]">
        <Image src="/images/brand/cf0dff52-d3d5-4c61-ba48-f56a303f2133.JPG" alt="What is Zafranly: authentic products, Kashmir crafts and local artisans" fill priority sizes="(max-width: 1180px) 100vw, 1180px" className="object-cover"/>
      </div>
    </section>
    <InformationPage
      eyebrow="Our purpose"
      title="A marketplace rooted in Kashmir"
      intro="Zafranly brings together products, stories and makers from Jammu & Kashmir, making it easier to discover the craft and character of the region."
      sections={[
        { heading: "More than a marketplace", paragraphs: ["Every product listing is an invitation to learn about its materials, maker and place of origin. Product details and origin claims are shown as provided and verified by the Zafranly team.", "We want shopping to support the people and traditions behind the products, while giving customers clear information before they order."] },
        { heading: "Meet the makers", paragraphs: ["Our artisan profiles share the stories of participating craftspeople. Profiles are published with the artisan’s consent.", "Explore the current maker profiles and journal stories to learn more about the people and processes behind the collection."] },
      ]}
    />
  </>;
}
