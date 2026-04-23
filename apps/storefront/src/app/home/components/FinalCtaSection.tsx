import Link from 'next/link';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function FinalCtaSection() {
  return (
    <section
      className="home-final-cta home-surface-white pt-8 pb-(--section-py-lg)"
      aria-label="Final call to action"
    >
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div className="home-final-cta__panel overflow-hidden rounded-[34px] border border-slate-200/80 bg-linear-to-br from-slate-50 via-white to-teal-50/70 px-6 py-8 shadow-[0_24px_70px_rgba(8,27,48,0.08)] md:px-9 md:py-10">
          <div className="home-final-cta__content mx-auto max-w-[48rem] text-center">
            <span className="home-final-cta__eyebrow text-marine inline-flex items-center gap-2 rounded-full border border-white bg-white/90 px-3 py-1 font-sans text-[0.7rem] font-bold tracking-[0.06em] uppercase shadow-sm">
              <Sparkles size={14} />
              Ready To Plan
            </span>
            <h2 className="home-final-cta__title text-navy mt-4 mb-0 text-[clamp(1.6rem,3vw,2.7rem)] leading-[1.05]">
              Book the Istanbul experience that fits your trip best.
            </h2>
            <p className="home-final-cta__copy mx-auto mt-4 mb-0 max-w-[52ch] text-[0.98rem] leading-7 text-slate-600">
              Browse verified best sellers, request a private plan, or let the SeaLand team shape
              the right day around your schedule.
            </p>

            <div className="home-final-cta__actions mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button
                asChild
                size="lg"
                pill
                className="bg-teal hover:bg-marine text-white shadow-[0_14px_34px_rgba(26,107,138,0.22)]"
              >
                <Link href="/tours">
                  <Compass size={18} />
                  Browse all experiences
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                pill
                className="border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              >
                <Link href="/contact-us">
                  Plan a custom itinerary
                  <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
