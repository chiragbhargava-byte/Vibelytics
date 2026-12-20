import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { EnginesShowcase } from "@/components/landing/EnginesShowcase";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { FieldCtaSection } from "@/components/landing/FieldCtaSection";
import { Footer } from "@/components/landing/Footer";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ground text-ink">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <EnginesShowcase />
        <HowItWorksSection />
        <FieldCtaSection />
      </main>
      <Footer />
    </div>
  );
}
