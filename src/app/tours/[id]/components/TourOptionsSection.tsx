'use client';
import { useState } from 'react';
import { ChevronUp, ChevronDown, MapPin, Languages, Check, CreditCard } from 'lucide-react';

interface TourOption {
  id: string;
  title: string;
  description?: string;
  price: number;
  originalPrice?: number;
  discountPct?: number;
  isPopular: boolean;
  greetingLang?: string;
  meetingPoint?: string;
  cancellationHrs?: number;
  reserveNowPay: boolean;
}

interface Props {
  options: TourOption[];
  selectedDate: string;
  selectedTime: string;
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onContinue: (id: string) => void;
}

export function TourOptionsSection({
  options,
  selectedDate,
  selectedTime,
  formatPrice,
  onSelectOption,
  onContinue,
}: Props) {
  const [expandedId, setExpandedId] = useState<string>(
    options.find((o) => o.isPopular)?.id || options[0]?.id || ''
  );

  if (!options.length) return null;

  return (
    <section className="scroll-mt-24" id="options" style={{ marginBottom: '3rem' }}>
      <h2 className="text-foreground mb-4 text-xl font-bold">
        Choose from {options.length} available option{options.length !== 1 ? 's' : ''}
      </h2>
      <div className="flex flex-col gap-3">
        {options.map((opt) => {
          const isExpanded = expandedId === opt.id;
          return (
            <div
              key={opt.id}
              className={`relative cursor-pointer rounded-2xl border bg-white p-5 transition-all ${isExpanded ? 'border-marine shadow-md' : 'border-border hover:border-marine/40'}`}
              onClick={() => {
                setExpandedId(opt.id);
                onSelectOption(opt.id);
              }}
            >
              {opt.isPopular && (
                <span className="bg-marine absolute -top-2.5 left-4 rounded-full px-3 py-0.5 text-[0.68rem] font-bold text-white">
                  Popular
                </span>
              )}

              <div className={`flex items-center justify-between ${isExpanded ? 'mb-3' : ''}`}>
                <h3
                  className={`font-bold ${isExpanded ? 'text-marine text-lg' : 'text-foreground text-base'}`}
                >
                  {opt.title}
                </h3>
                {!isExpanded && (
                  <div className="flex items-center gap-2">
                    <span className="text-marine font-bold">{formatPrice(opt.price)}</span>
                    <ChevronDown size={20} className="text-muted-foreground" />
                  </div>
                )}
                {isExpanded && <ChevronUp size={20} className="text-marine" />}
              </div>

              {isExpanded && (
                <>
                  {opt.description && (
                    <p className="text-muted-foreground mb-3 text-sm">
                      {opt.description.slice(0, 200)}...
                      <a href="#" className="text-marine ml-1">
                        Read more
                      </a>
                    </p>
                  )}

                  <div className="mb-4 flex flex-col gap-2">
                    {opt.greetingLang && (
                      <div className="text-foreground flex items-center gap-2 text-sm">
                        <Languages size={20} className="text-muted-foreground shrink-0" />
                        <span>Host or greeter: {opt.greetingLang}</span>
                      </div>
                    )}
                    {opt.meetingPoint && (
                      <div className="text-foreground flex items-start gap-2 text-sm">
                        <MapPin size={20} className="text-muted-foreground mt-0.5 shrink-0" />
                        <p className="m-0">{opt.meetingPoint}</p>
                      </div>
                    )}
                    {selectedDate && (
                      <div className="bg-muted/50 mt-2 rounded-xl p-3">
                        <p className="text-muted-foreground mb-0.5 text-xs font-semibold tracking-wider uppercase">
                          Starting time
                        </p>
                        <p className="text-foreground m-0 text-sm font-medium">
                          {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                        {selectedTime && (
                          <p className="text-marine m-0 mt-0.5 text-lg font-bold">{selectedTime}</p>
                        )}
                      </div>
                    )}
                    <div className="mt-1 flex flex-col gap-1.5">
                      {opt.cancellationHrs && (
                        <div className="flex items-center gap-2 text-sm text-green-700">
                          <Check size={20} className="shrink-0" />
                          <span>Cancel before {opt.cancellationHrs}h prior for a full refund</span>
                        </div>
                      )}
                      {opt.reserveNowPay && (
                        <div className="text-foreground flex items-center gap-2 text-sm">
                          <CreditCard size={20} className="text-muted-foreground shrink-0" />
                          <span>
                            You can reserve now &amp; pay later.{' '}
                            <a href="#" className="text-marine">
                              Learn more
                            </a>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-border flex items-end justify-between border-t pt-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-marine text-xl font-bold">
                          {formatPrice(opt.price)}
                        </span>
                        {opt.originalPrice && (
                          <span className="text-muted-foreground text-sm line-through">
                            {formatPrice(opt.originalPrice)}
                          </span>
                        )}
                        {opt.discountPct && (
                          <span className="bg-coral/10 text-coral rounded-full px-2 py-0.5 text-xs font-bold">
                            -{opt.discountPct}%
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        1 Adult × {formatPrice(opt.price)}
                      </p>
                    </div>
                    <button
                      className="bg-marine rounded-xl px-6 py-2.5 font-bold text-white transition-opacity hover:opacity-90"
                      onClick={(e) => {
                        e.stopPropagation();
                        onContinue(opt.id);
                      }}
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
