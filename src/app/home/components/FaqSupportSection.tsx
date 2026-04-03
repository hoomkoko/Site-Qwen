import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FaqMiniList } from './FaqMiniList';
import { SupportChannelsCard } from './SupportChannelsCard';

const faqItems = [
  {
    question: 'Can I cancel for free?',
    answer:
      'Most experiences allow free cancellation up to 24 hours before start time. Exact policy appears on each tour page.',
  },
  {
    question: 'How fast is confirmation?',
    answer:
      'Bookings are confirmed instantly in most cases. You will receive confirmation details by email after checkout.',
  },
  {
    question: 'Do you support private bookings?',
    answer:
      'Yes. Private options are available for selected tours and yachts. Reach support for custom planning.',
  },
  {
    question: 'Which payment methods are accepted?',
    answer: 'Major credit and debit cards are supported through secure checkout flows.',
  },
];

export function FaqSupportSection() {
  return (
    <section className="py-section bg-white" aria-label="FAQ and support">
      <div className="container">
        <div className="grid gap-16 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <div className="mb-8">
              <span className="bg-marine/10 font-ui text-marine inline-flex items-center rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase">
                FAQ & Support
              </span>
              <h2 className="mt-2 text-[clamp(1.45rem,2.9vw,2.35rem)] font-bold">
                Frequently Asked Questions
              </h2>
            </div>
            <FaqMiniList items={faqItems} />
            <Link
              href="/faqs"
              className="font-ui text-marine mt-3 inline-flex items-center gap-1.5 text-sm no-underline hover:underline"
            >
              View all FAQs
              <ArrowRight size={15} />
            </Link>
          </div>
          <SupportChannelsCard />
        </div>
      </div>
    </section>
  );
}
