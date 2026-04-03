'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqMiniListProps {
  items: FaqItem[];
}

export function FaqMiniList({ items }: FaqMiniListProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="border-border overflow-hidden rounded-2xl border bg-white">
      {items.map((item, index) => {
        const open = openIndex === index;
        const panelId = `faq-panel-${index}`;
        const buttonId = `faq-btn-${index}`;
        return (
          <article
            key={item.question}
            className={`${index > 0 ? 'border-border/60 border-t' : ''}`}
            data-open={open ? 'true' : 'false'}
          >
            <button
              id={buttonId}
              type="button"
              className="font-ui text-foreground hover:bg-muted/50 flex w-full items-center justify-between bg-white px-4 py-3.5 text-left text-[0.9rem] font-semibold transition-colors"
              onClick={() => setOpenIndex(open ? null : index)}
              aria-expanded={open}
              aria-controls={panelId}
            >
              <span>{item.question}</span>
              <ChevronDown
                size={16}
                className={`shrink-0 transition-transform duration-[260ms] ${open ? 'rotate-180' : ''}`}
              />
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={`text-muted-foreground grid text-[0.86rem] transition-all duration-[260ms] ${
                open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <p className={`m-0 px-4 ${open ? 'pb-3.5' : ''}`}>{item.answer}</p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
