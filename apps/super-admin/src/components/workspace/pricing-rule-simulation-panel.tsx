'use client';

import { useMemo, useState } from 'react';

type SimulationRule = {
  id: string;
  name: string;
  type: string;
  multiplier: number;
  priority: number;
  isActive: boolean;
  minDaysBefore?: number | null;
  maxDaysBefore?: number | null;
  minOccupancy?: number | null;
  minGroupSize?: number | null;
  maxGroupSize?: number | null;
  scope: 'global' | 'tour';
  tour?: {
    id: string;
    title: string;
  } | null;
};

type SimulationTour = {
  id: string;
  title: string;
};

function matchesRule(
  rule: SimulationRule,
  context: {
    tourId: string;
    daysBefore: number;
    occupancyPct: number;
    groupSize: number;
    includeInactive: boolean;
  }
) {
  if (!context.includeInactive && !rule.isActive) {
    return false;
  }

  if (rule.scope === 'tour' && rule.tour?.id && context.tourId && rule.tour.id !== context.tourId) {
    return false;
  }

  if (typeof rule.minDaysBefore === 'number' && context.daysBefore < rule.minDaysBefore) {
    return false;
  }

  if (typeof rule.maxDaysBefore === 'number' && context.daysBefore > rule.maxDaysBefore) {
    return false;
  }

  if (typeof rule.minOccupancy === 'number' && context.occupancyPct < rule.minOccupancy) {
    return false;
  }

  if (typeof rule.minGroupSize === 'number' && context.groupSize < rule.minGroupSize) {
    return false;
  }

  if (typeof rule.maxGroupSize === 'number' && context.groupSize > rule.maxGroupSize) {
    return false;
  }

  return true;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 2,
  }).format(value);
}

export function PricingRuleSimulationPanel({
  rules,
  tours,
}: {
  rules: SimulationRule[];
  tours: SimulationTour[];
}) {
  const [basePrice, setBasePrice] = useState('2500');
  const [costBasis, setCostBasis] = useState('1700');
  const [daysBefore, setDaysBefore] = useState('7');
  const [occupancyPct, setOccupancyPct] = useState('45');
  const [groupSize, setGroupSize] = useState('2');
  const [tourId, setTourId] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);

  const computed = useMemo(() => {
    const parsedBase = Number.parseFloat(basePrice);
    const parsedCost = Number.parseFloat(costBasis);
    const parsedDaysBefore = Number.parseInt(daysBefore, 10);
    const parsedOccupancy = Number.parseFloat(occupancyPct);
    const parsedGroupSize = Number.parseInt(groupSize, 10);

    const safeBasePrice = Number.isFinite(parsedBase) && parsedBase > 0 ? parsedBase : 0;
    const safeCost = Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0;
    const safeDaysBefore = Number.isFinite(parsedDaysBefore) ? parsedDaysBefore : 0;
    const safeOccupancy = Number.isFinite(parsedOccupancy) ? parsedOccupancy : 0;
    const safeGroupSize =
      Number.isFinite(parsedGroupSize) && parsedGroupSize > 0 ? parsedGroupSize : 1;

    const matchingRules = rules
      .filter((rule) =>
        matchesRule(rule, {
          tourId,
          daysBefore: safeDaysBefore,
          occupancyPct: safeOccupancy,
          groupSize: safeGroupSize,
          includeInactive,
        })
      )
      .sort((left, right) => right.priority - left.priority);
    const selectedRule = matchingRules[0] ?? null;
    const finalPrice = selectedRule
      ? Math.round(safeBasePrice * selectedRule.multiplier * 100) / 100
      : safeBasePrice;
    const delta = finalPrice - safeBasePrice;
    const marginPct = finalPrice > 0 ? ((finalPrice - safeCost) / finalPrice) * 100 : 0;

    return {
      safeBasePrice,
      safeCost,
      finalPrice,
      delta,
      marginPct,
      selectedRule,
      matchingRules,
    };
  }, [basePrice, costBasis, daysBefore, groupSize, includeInactive, occupancyPct, rules, tourId]);

  return (
    <section className="workspace-panel">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Simulation</span>
          <h2>Rule and margin impact sandbox</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <label className="field">
          <span>Base price (TRY)</span>
          <input
            type="number"
            value={basePrice}
            min="0"
            onChange={(event) => setBasePrice(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Cost basis (TRY)</span>
          <input
            type="number"
            value={costBasis}
            min="0"
            onChange={(event) => setCostBasis(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Days before departure</span>
          <input
            type="number"
            value={daysBefore}
            onChange={(event) => setDaysBefore(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Occupancy %</span>
          <input
            type="number"
            value={occupancyPct}
            min="0"
            max="100"
            onChange={(event) => setOccupancyPct(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Group size</span>
          <input
            type="number"
            value={groupSize}
            min="1"
            onChange={(event) => setGroupSize(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Tour context</span>
          <select value={tourId} onChange={(event) => setTourId(event.target.value)}>
            <option value="">Any tour</option>
            {tours.map((tour) => (
              <option key={tour.id} value={tour.id}>
                {tour.title}
              </option>
            ))}
          </select>
        </label>
        <label className="studio-checkbox">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(event) => setIncludeInactive(event.target.checked)}
          />
          <span>Include inactive rules</span>
        </label>
      </div>

      <div className="metric-strip">
        <article className="metric-tile">
          <span>Selected rule</span>
          <strong>{computed.selectedRule?.name ?? 'None'}</strong>
          <small>
            {computed.selectedRule?.type ?? 'No matching rule under current conditions'}
          </small>
        </article>
        <article className="metric-tile">
          <span>Final price</span>
          <strong>{formatCurrency(computed.finalPrice)}</strong>
          <small>
            Delta {computed.delta >= 0 ? '+' : ''}
            {formatCurrency(computed.delta)}
          </small>
        </article>
        <article className="metric-tile">
          <span>Margin</span>
          <strong>{computed.marginPct.toFixed(1)}%</strong>
          <small>
            Base {formatCurrency(computed.safeBasePrice)} / Cost {formatCurrency(computed.safeCost)}
          </small>
        </article>
      </div>

      <div className="stack-list">
        {computed.matchingRules.length ? (
          computed.matchingRules.slice(0, 8).map((rule, index) => (
            <div key={rule.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>
                  {index + 1}. {rule.name}
                </strong>
                <span>
                  {rule.type} | priority {rule.priority} | {rule.multiplier.toFixed(2)}x
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="stack-row">
            <div className="stack-row-copy">
              <strong>No rules matched</strong>
              <span>Adjust scenario values to simulate another pricing condition.</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
