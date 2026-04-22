'use client';

import { createContext, useContext, useId, useRef } from 'react';

interface TabsContextValue {
  activeTab: string;
  onTabChange: (id: string) => void;
  baseId: string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs subcomponent used outside <Tabs>');
  return ctx;
}

export interface TabsProps {
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
  className?: string;
}

export function Tabs({ activeTab, onTabChange, children, className }: TabsProps) {
  const baseId = useId();
  return (
    <TabsContext.Provider value={{ activeTab, onTabChange, baseId }}>
      <div className={['ui-tabs', className].filter(Boolean).join(' ')}>{children}</div>
    </TabsContext.Provider>
  );
}

export interface TabListProps {
  children: React.ReactNode;
  className?: string;
}

export function TabList({ children, className }: TabListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent) {
    const tabs = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    if (!tabs) return;
    const arr = Array.from(tabs);
    const idx = arr.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      arr[(idx + 1) % arr.length]?.focus();
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      arr[(idx - 1 + arr.length) % arr.length]?.focus();
    }
    if (e.key === 'Home') {
      e.preventDefault();
      arr[0]?.focus();
    }
    if (e.key === 'End') {
      e.preventDefault();
      arr[arr.length - 1]?.focus();
    }
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      onKeyDown={onKeyDown}
      className={['ui-tab-list', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}

export interface TabProps {
  id: string;
  children: React.ReactNode;
  disabled?: boolean;
  controlsId?: string | null;
}

export function Tab({ id, children, disabled, controlsId }: TabProps) {
  const { activeTab, onTabChange, baseId } = useTabsContext();
  const isActive = activeTab === id;
  const resolvedControlsId = controlsId ?? `${baseId}-panel-${id}`;

  return (
    <button
      role="tab"
      type="button"
      id={`${baseId}-tab-${id}`}
      aria-controls={controlsId === null ? undefined : resolvedControlsId}
      aria-selected={isActive}
      tabIndex={isActive ? 0 : -1}
      data-active={isActive ? 'true' : undefined}
      disabled={disabled}
      className="ui-tab"
      onClick={() => onTabChange(id)}
    >
      {children}
    </button>
  );
}

export interface TabPanelProps {
  id: string;
  children: React.ReactNode;
  className?: string;
}

export function TabPanel({ id, children, className }: TabPanelProps) {
  const { activeTab, baseId } = useTabsContext();
  if (activeTab !== id) return null;

  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${id}`}
      aria-labelledby={`${baseId}-tab-${id}`}
      tabIndex={0}
      className={['ui-tab-panel', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
