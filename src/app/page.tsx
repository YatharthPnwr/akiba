import { Calculator } from "@/components/Calculator";
import { Faq } from "@/components/site/Faq";
import { HeroIntro } from "@/components/site/HeroIntro";
import { HowItWorks } from "@/components/site/HowItWorks";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Calculator intro={<HeroIntro />} />
        <HowItWorks />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
