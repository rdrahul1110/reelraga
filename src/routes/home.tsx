import { createFileRoute } from "@tanstack/react-router";
import { Calculator, Problems } from "@/components/home/Calculator";
import { Faq, FinalCta, Honest, HomeFooter, Lanes, StickyCta } from "@/components/home/Closing";
import { BreakoutStrip, Hero, HomeNav } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { InsideBreakout } from "@/components/home/InsideBreakout";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "ReelRaga — Find singing Reels that broke out, then shoot yours" },
      {
        name: "description",
        content:
          "ReelRaga finds singing Reels that got 5x their creator's followers, shows why they worked, and gives you a shoot plan you can film on your phone today.",
      },
      { property: "og:title", content: "ReelRaga — Your next cover could break out" },
      { property: "og:description", content: "Real breakout singing Reels from creators your size, why each one worked, and a shoot plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="min-h-screen bg-ink pb-[76px] md:pb-0">
      <HomeNav />
      <main>
        <Hero />
        <BreakoutStrip />
        <Problems />
        <Calculator />
        <HowItWorks />
        <InsideBreakout />
        <Honest />
        <Lanes />
        <Faq />
        <FinalCta />
      </main>
      <HomeFooter />
      <StickyCta />
    </div>
  );
}
