'use client';

import type { SectionCardDef, FormSection } from './tour-studio-section-cards';
import { TOUR_STUDIO_TABS, type TourStudioTabId } from './tour-studio-tab-defs';

interface TourStudioTabNavProps {
  activeTab: TourStudioTabId;
  focusedSection: FormSection;
  visibleCards: SectionCardDef[];
  tabAlerts?: Partial<Record<TourStudioTabId, { blockers: number; warnings: number }>>;
  onTabChange: (tab: TourStudioTabId) => void;
  onSectionChange: (section: FormSection) => void;
}

export function TourStudioTabNav({
  activeTab,
  focusedSection,
  visibleCards,
  tabAlerts = {},
  onTabChange,
  onSectionChange,
}: TourStudioTabNavProps) {
  return (
    <nav className="ts-tab-nav" aria-label="Tour studio sections">
      <div className="ts-tab-nav-list" role="tablist">
        {TOUR_STUDIO_TABS.map((tab) => {
          const alerts = tabAlerts[tab.id];
          const hasBlocker = (alerts?.blockers ?? 0) > 0;
          const hasWarning = (alerts?.warnings ?? 0) > 0;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={
                hasBlocker
                  ? `${tab.label} — has blockers`
                  : hasWarning
                    ? `${tab.label} — has warnings`
                    : tab.label
              }
              className="ts-tab-nav-item"
              data-active={isActive ? 'true' : undefined}
              data-alert={hasBlocker ? 'blocker' : hasWarning ? 'warning' : undefined}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
              {(hasBlocker || hasWarning) && (
                <span className="ts-tab-alert-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {visibleCards.length > 1 && (
        <div className="ts-tab-nav-sections" role="tablist" aria-label="Section within tab">
          {visibleCards.map((card) => (
            <button
              key={card.overviewId}
              type="button"
              role="tab"
              aria-selected={focusedSection === card.id}
              className="ts-section-filter-chip"
              data-active={focusedSection === card.id ? 'true' : undefined}
              onClick={() => onSectionChange(card.id)}
            >
              {card.label}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}
