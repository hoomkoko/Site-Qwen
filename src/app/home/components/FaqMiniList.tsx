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
        return (
          <article key={item.question} className="home-faq-item" data-open={open ? 'true' : 'false'}>
            <button type="button" className="home-faq-item__button" onClick={() => setOpenIndex(open ? null : index)}>
              <span>{item.question}</span>
              <ChevronDown size={16} />
            </button>
            <p className="home-faq-item__answer">{item.answer}</p>
          </article>
        );
      })}
    </div>
  );
}
