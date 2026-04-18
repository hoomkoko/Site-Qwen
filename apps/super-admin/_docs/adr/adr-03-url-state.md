# ADR-03: URL Is the Source of Truth for Filter, Sort, and View State

- Status: Accepted
- Date: 2026-04-18

## Context

Internal operators need shareable links, refresh-safe queue views, and predictable saved-filter behavior without a new client state framework.

## Decision

- Filter, sort, pane, tab, range, and saved-view state should live in search params unless there is a strong reason not to.
- Local component state is reserved for ephemeral UI state, not durable navigation state.

## Consequences

- Surfaces remain bookmarkable and collaborative.
- Route transitions keep state naturally in sync with data loading.
- New queue and editor tabs should expose their durable state through URL helpers rather than hidden component state.

## Repository notes

- Bookings saved views and Settings tabs already use this pattern and serve as reference implementations.
