import Link from 'next/link';
import { Mail, MessageCircle, Phone } from 'lucide-react';

export function SupportChannelsCard() {
  return (
    <aside
      className="rounded-[2.5rem] border border-slate-100 bg-white p-8 shadow-[0_20px_60px_-12px_rgba(0,0,0,0.1)]"
      aria-label="Support channels"
    >
      <h3 className="m-0 text-lg font-bold">Need help before booking?</h3>
      <p className="text-muted-foreground mt-2 text-[0.87rem]">
        Our team can help with itinerary fit, private options, and booking questions.
      </p>

      <div className="mt-4 flex flex-col gap-2.5">
        <Link
          href="https://wa.me/905439366370"
          target="_blank"
          rel="noopener noreferrer"
          className="border-border hover:border-marine hover:bg-marine/5 flex items-center gap-2.5 rounded-xl border px-3 py-2.5 no-underline transition-colors"
        >
          <span className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-green-100 text-green-900">
            <MessageCircle size={18} />
          </span>
          <span>
            <em className="text-muted-foreground block text-xs font-normal not-italic">WhatsApp</em>
            <strong className="text-foreground block text-sm">+90 543 936 63 70</strong>
          </span>
        </Link>

        <Link
          href="mailto:info@sealandtrip.com"
          className="border-border hover:border-marine hover:bg-marine/5 flex items-center gap-2.5 rounded-xl border px-3 py-2.5 no-underline transition-colors"
        >
          <span className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-sky-100 text-sky-900">
            <Mail size={18} />
          </span>
          <span>
            <em className="text-muted-foreground block text-xs font-normal not-italic">Email</em>
            <strong className="text-foreground block text-sm">info@sealandtrip.com</strong>
          </span>
        </Link>

        <Link
          href="/contact"
          className="border-border hover:border-marine hover:bg-marine/5 flex items-center gap-2.5 rounded-xl border px-3 py-2.5 no-underline transition-colors"
        >
          <span className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-purple-100 text-purple-900">
            <Phone size={18} />
          </span>
          <span>
            <em className="text-muted-foreground block text-xs font-normal not-italic">
              Contact page
            </em>
            <strong className="text-foreground block text-sm">Open support form</strong>
          </span>
        </Link>
      </div>
    </aside>
  );
}
