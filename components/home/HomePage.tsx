import { HomeHero } from "@/components/home/HomeHero";
import { ProgramsShowcase } from "@/components/home/ProgramsShowcase";
import { HeroesStrip } from "@/components/home/HeroesStrip";
import { WhyUs } from "@/components/home/WhyUs";
import { HowItWorks } from "@/components/home/HowItWorks";
import { SocialProof } from "@/components/home/SocialProof";
import { Faq } from "@/components/home/Faq";
import { FinalCta } from "@/components/home/FinalCta";
import { SiteFooter } from "@/components/home/SiteFooter";
import { PublicHeader } from "@/components/PublicHeader";
import s from "@/components/album/album.module.css";
import story from "@/components/album/story.module.css";
import type { Locale } from "@/lib/i18n";

export function HomePage({ locale = "ru" }: { locale?: Locale }) {
  return (
    <div className={s.home}>
      <PublicHeader locale={locale} home />
      <main id="main">
        <HomeHero locale={locale} />
        <ProgramsShowcase locale={locale} />
        <HeroesStrip locale={locale} />
        <WhyUs locale={locale} />
        <SocialProof locale={locale} />
        <div className={story.planning}>
          <div className={story.planningGrid}>
            <HowItWorks locale={locale} />
            <Faq locale={locale} />
          </div>
        </div>
        <FinalCta locale={locale} />
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
