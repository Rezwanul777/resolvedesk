import { AiPriority } from "@/components/home/ai-priority";
import { DashboardPreview } from "@/components/home/dashboard-preview";
import { Deadlines } from "@/components/home/deadlines";
import { Faq } from "@/components/home/faq";
import { Features } from "@/components/home/features";
import { FinalCta } from "@/components/home/final-cta";
import { HomeFooter } from "@/components/home/footer";
import { HelpCenter } from "@/components/home/help-center";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Pricing } from "@/components/home/pricing";
import { Problem } from "@/components/home/problem";
import { RoleTabs } from "@/components/home/role-tabs";
import { Security } from "@/components/home/security";
import { StatsStrip } from "@/components/home/stats-strip";
import { SiteHeader } from "@/components/site-header";

/**
 * The home page is a stack of 14 sections. Each one lives in its own file under components/home,
 * so a section can be changed without touching the others.
 */
export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <StatsStrip />
        <Problem />
        <Features />
        <HowItWorks />
        <RoleTabs />
        <Deadlines />
        <AiPriority />
        <HelpCenter />
        <DashboardPreview />
        <Security />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <HomeFooter />
    </>
  );
}