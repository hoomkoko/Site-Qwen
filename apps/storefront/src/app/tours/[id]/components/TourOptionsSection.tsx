'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Check, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TourOptionViewModel } from '../lib/pdp-view-model';

interface Props {
  options: TourOptionViewModel[];
  selectedDate: string;
  selectedTime: string;
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onAddToCart: (id: string) => void;
  onBookNow: (id: string) => void;
}

export function TourOptionsSection({
  options,
  selectedDate,
  selectedTime,
  formatPrice,
  onSelectOption,
  onAddToCart,
  onBookNow,
}: Props) {
  const [expandedId, setExpandedId] = useState<string>(
    options.find((option) => option.isDefault)?.id ||
      options.find((option) => option.isPopular)?.id ||
      options[0]?.id ||
      ''
  );

  if (!options.length) return null;

  return (
    <section className="mb-12 scroll-mt-24" id="options">
      <h2 className="text-foreground mb-4 text-xl font-bold">
        Choose from {options.length} available option{options.length !== 1 ? 's' : ''}
      </h2>
      <div className="flex flex-col gap-3">
        {options.map((option) => {
          const isExpanded = expandedId === option.id;
          return (
            <div
              key={option.id}
              className={`bg-card relative cursor-pointer rounded-2xl border p-5 transition-all ${isExpanded ? 'border-marine shadow-[var(--shadow-card)]' : 'border-border hover:border-marine/40'}`}
              onClick={() => {
                setExpandedId(option.id);
                onSelectOption(option.id);
              }}
            >
              {option.isPopular ? (
                <span className="bg-marine absolute -top-2.5 left-4 rounded-full px-3 py-0.5 text-[0.68rem] font-bold text-white">
                  Popular
                </span>
              ) : null}
              {option.isDefault ? (
                <span className="bg-card text-foreground absolute -top-2.5 right-4 rounded-full px-3 py-0.5 text-[0.68rem] font-bold shadow-sm">
                  Default
                </span>
              ) : null}

              <div className={`flex items-center justify-between ${isExpanded ? 'mb-3' : ''}`}>
                <h3
                  className={`font-bold ${isExpanded ? 'text-marine text-lg' : 'text-foreground text-base'}`}
                >
                  {option.title}
                </h3>
                {!isExpanded ? (
                  <div className="flex items-center gap-2">
                    <span className="text-marine font-bold">{formatPrice(option.price)}</span>
                    <ChevronDown size={20} className="text-muted-foreground" />
                  </div>
                ) : (
                  <ChevronUp size={20} className="text-marine" />
                )}
              </div>

              {isExpanded ? (
                <>
                  {option.description ? (
                    <p className="text-muted-foreground mb-3 text-sm">{option.description}</p>
                  ) : null}

                  <div className="mb-4 flex flex-col gap-2">
                    {(option.timeSlots?.length ?? 0) > 0 && !selectedTime ? (
                      <div className="bg-muted/50 text-foreground rounded-xl px-3 py-2 text-sm">
                        Available times: {option.timeSlots?.join(', ')}
                      </div>
                    ) : null}
                    {option.availabilityNote ? (
                      <div className="rounded-xl bg-[var(--bg-warning)] px-3 py-2 text-sm text-[var(--color-warning)]">
                        {option.availabilityNote}
                      </div>
                    ) : null}
                    {selectedDate ? (
                      <div className="bg-muted/50 mt-2 rounded-xl p-3">
                        <p className="text-muted-foreground mb-0.5 text-xs font-semibold tracking-wider uppercase">
                          Starting time
                        </p>
                        <p className="text-foreground m-0 text-sm font-medium">
                          {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                        {selectedTime ? (
                          <p className="text-marine m-0 mt-0.5 text-lg font-bold">{selectedTime}</p>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="mt-1 flex flex-col gap-1.5">
                      {option.cancellationHrs ? (
                        <div className="flex items-center gap-2 text-sm text-[var(--color-success)]">
                          <Check size={20} className="shrink-0" />
                          <span>
                            Cancel before {option.cancellationHrs}h prior for a full refund
                          </span>
                        </div>
                      ) : null}
                      {option.reserveNowPay ? (
                        <div className="text-foreground flex items-center gap-2 text-sm">
                          <CreditCard size={20} className="text-muted-foreground shrink-0" />
                          <span>Reserve now and pay later.</span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="border-border flex items-end justify-between border-t pt-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-marine text-xl font-bold">
                          {formatPrice(option.price)}
                        </span>
                        {option.originalPrice ? (
                          <span className="text-muted-foreground text-sm line-through">
                            {formatPrice(option.originalPrice)}
                          </span>
                        ) : null}
                        {option.discountPct ? (
                          <span className="bg-coral/10 text-coral rounded-full px-2 py-0.5 text-xs font-bold">
                            -{option.discountPct}%
                          </span>
                        ) : null}
                      </div>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        1 Adult x {formatPrice(option.price)}
                      </p>
                      {option.childPrice ? (
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          Child price: {formatPrice(option.childPrice)}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="border-marine text-marine hover:bg-marine/5 rounded-xl border-2 px-4 py-2.5 text-sm font-bold"
                        onClick={(event) => {
                          event.stopPropagation();
                          onAddToCart(option.id);
                        }}
                      >
                        Add to Cart
                      </Button>
                      <Button
                        className="bg-marine hover:bg-marine/90 rounded-xl px-4 py-2.5 font-bold text-white shadow-md"
                        onClick={(event) => {
                          event.stopPropagation();
                          onBookNow(option.id);
                        }}
                      >
                        Book Now
                      </Button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
