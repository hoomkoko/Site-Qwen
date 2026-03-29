import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FaqMiniList } from './FaqMiniList';
import { SupportChannelsCard } from './SupportChannelsCard';

const faqItems = [
  {
    question: 'Can I cancel for free?',
    answer: 'Most experiences allow free cancellation up to 24 hours before start time. Exact policy appears on each tour page.',
  },
  {
    question: 'How fast is confirmation?',
    answer: 'Bookings are confirmed instantly in most cases. You will receive confirmation details by email after checkout.',
  },
  {
    question: 'Do you support private bookings?',
    answer: 'Yes. Private options are available for selected tours and yachts. Reach support for custom planning.',
  },
  {
    question: 'Which payment methods are accepted?',
    answer: 'Major credit and debit cards are supported through secure checkout flows.',
  },
];

export function FaqSupportSection() {
  return (
    <section className="home-faq-support" aria-label="FAQ and support">
      <div className="container">
        <div className="home-faq-support__layout">
          <div>
            <div className="home-section-head">
              <span className="home-badge">FAQ & Support</span>
              <h2>Answers and human support in one place</h2>
              <p>Resolve key booking questions quickly, then talk to our team if you need help.</p>
            </div>
            <FaqMiniList items={faqItems} />
            <Link href="/faqs" className="home-faq-support__more">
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
