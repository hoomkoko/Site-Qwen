'use client';
import { useState } from 'react';
import { ChevronUp, ChevronDown, MapPin, Languages, Check, CreditCard } from 'lucide-react';

interface TourOption { id: string; title: string; description?: string; price: number;
  originalPrice?: number; discountPct?: number; isPopular: boolean; greetingLang?: string;
  meetingPoint?: string; cancellationHrs?: number; reserveNowPay: boolean; }

interface Props {
  options: TourOption[];
  selectedDate: string;
  selectedTime: string;
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onContinue: (id: string) => void;
}

export function TourOptionsSection({ options, selectedDate, selectedTime, formatPrice, onSelectOption, onContinue }: Props) {
  const [expandedId, setExpandedId] = useState<string>(options.find(o => o.isPopular)?.id || options[0]?.id || '');

  if (!options.length) return null;

  return (
    <section className="scroll-mt-24" id="options" style={{ marginBottom: '3rem' }}>
      <h2 className="pdp-options__title">
        Choose from {options.length} available option{options.length !== 1 ? 's' : ''}
      </h2>
      <div className="pdp-options__list">
        {options.map(opt => {
          const isExpanded = expandedId === opt.id;
          return (
            <div
              key={opt.id}
              className={`pdp-option${isExpanded ? ' pdp-option--expanded' : ''}`}
              onClick={() => { setExpandedId(opt.id); onSelectOption(opt.id); }}
            >
              {opt.isPopular && (
                <span className="pdp-option__popular-badge">Popular</span>
              )}

              <div className={`pdp-option__header${isExpanded ? ' pdp-option__header--expanded' : ''}`}>
                <h3 className={`pdp-option__title${isExpanded ? ' pdp-option__title--expanded' : ' pdp-option__title--collapsed'}`}>
                  {opt.title}
                </h3>
                {!isExpanded && (
                  <div className="pdp-option__collapsed-right">
                    <span className="pdp-option__collapsed-price">{formatPrice(opt.price)}</span>
                    <ChevronDown size={20} color="#94a3b8" />
                  </div>
                )}
                {isExpanded && <ChevronUp size={20} color="var(--color-primary)" />}
              </div>

              {isExpanded && (
                <>
                  {opt.description && (
                    <p className="pdp-option__description">
                      {opt.description.slice(0, 200)}...
                      <a href="#">Read more</a>
                    </p>
                  )}

                  <div className="pdp-option__details">
                    {opt.greetingLang && (
                      <div className="pdp-option__detail-row">
                        <Languages size={20} />
                        <span>Host or greeter: {opt.greetingLang}</span>
                      </div>
                    )}
                    {opt.meetingPoint && (
                      <div className="pdp-option__detail-row pdp-option__detail-row--top">
                        <MapPin size={20} />
                        <p className="pdp-option__meeting-point">{opt.meetingPoint}</p>
                      </div>
                    )}
                    {selectedDate && (
                      <div className="pdp-option__time-block">
                        <p className="pdp-option__time-label">Starting time</p>
                        <p className="pdp-option__time-date">
                          {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                        </p>
                        {selectedTime && <p className="pdp-option__time-value">{selectedTime}</p>}
                      </div>
                    )}
                    <div className="pdp-option__policies">
                      {opt.cancellationHrs && (
                        <div className="pdp-option__policy-row">
                          <Check size={20} />
                          <span>Cancel before {opt.cancellationHrs}h prior for a full refund</span>
                        </div>
                      )}
                      {opt.reserveNowPay && (
                        <div className="pdp-option__policy-row">
                          <CreditCard size={20} />
                          <span>You can reserve now &amp; pay later. <a href="#">Learn more</a></span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pdp-option__footer">
                    <div>
                      <div className="pdp-option__price-row">
                        <span className="pdp-option__price-amount">{formatPrice(opt.price)}</span>
                        {opt.originalPrice && (
                          <span className="pdp-option__price-original">{formatPrice(opt.originalPrice)}</span>
                        )}
                        {opt.discountPct && (
                          <span className="pdp-option__discount-badge">-{opt.discountPct}%</span>
                        )}
                      </div>
                      <p className="pdp-option__price-per">1 Adult × {formatPrice(opt.price)}</p>
                    </div>
                    <button
                      className="pdp-option__cta"
                      onClick={(e) => { e.stopPropagation(); onContinue(opt.id); }}
                    >
                      Continue
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
