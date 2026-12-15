import { LiqoHero } from '@/components/landing/LiqoHero';
import { LiqoPillars } from '@/components/landing/LiqoPillars';
import { LiqoShowcase } from '@/components/landing/LiqoShowcase';
import { LiqoSecurity } from '@/components/landing/LiqoSecurity';
import { LiqoEcosystem } from '@/components/landing/LiqoEcosystem';
import { LiqoCtaFooter } from '@/components/landing/LiqoCtaFooter';
import '@/components/landing/liqo-landing.css';

export default function HomePage() {
  return (
    <main className="liqo-landing">
      <LiqoHero />
      <LiqoPillars />
      <LiqoShowcase />
      <LiqoSecurity />
      <LiqoEcosystem />
      <LiqoCtaFooter />
    </main>
  );
}
