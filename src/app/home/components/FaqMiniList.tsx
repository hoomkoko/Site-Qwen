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
    <div className="home-faq-list">
      {items.map((item, index) => {
        const open = openIndex === index;
        const panelId = `faq-panel-${index}`;
        const buttonId = `faq-btn-${index}`;
        return (
          <article key={item.question} className="home-faq-item" data-open={open ? 'true' : 'false'}>
            <button
              id={buttonId}
              type="button"
              className="home-faq-item__button"
              onClick={() => setOpenIndex(open ? null : index)}
              aria-expanded={open}
              aria-controls={panelId}
            >
              <span>{item.question}</span>
              <ChevronDown size={16} />
            </button>
            <p
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className="home-faq-item__answer"
            >
              {item.answer}
            </p>
          </article>
        );
      })}
    </div>
  );
}
