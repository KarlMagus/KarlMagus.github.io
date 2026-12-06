import { Navbar } from '@/components/Navbar';
import { HeroSection } from '@/components/HeroSection';
import { AboutSection } from '@/components/AboutSection';
import { ProjectsSection } from '@/components/ProjectsSection';
import { CapabilitiesSection } from '@/components/CapabilitiesSection';
import { ContactSection } from '@/components/ContactSection';
import { Footer } from '@/components/Footer';
import { ConsentBanner } from '@/components/ConsentBanner';

export function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <Navbar isHomePage />
      <main>
        <HeroSection />
        <AboutSection />
        <ProjectsSection />
        <CapabilitiesSection />
        <ContactSection />
      </main>
      <Footer />
      <ConsentBanner />
    </div>
  );
}
