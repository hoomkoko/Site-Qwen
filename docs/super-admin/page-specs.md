# Super Admin Page Specs

## Overview

- Purpose: control-tower summary for release and catalog health.
- Must show:
  - release queue
  - tours with blockers
  - high-readiness tours
  - recent audit activity
  - environment and release posture

## Catalog Tours

- Purpose: master index for strategic tour management.
- Core UI:
  - saved views
  - dense filter rail
  - custom columns
  - bulk selection and bulk actions
  - status, completeness, publish posture, owner, and missing-content indicators
- Actions:
  - open studio
  - duplicate
  - archive/unarchive
  - quick status update

## Tour Editor Studio

- Purpose: guided product-builder workflow for one tour.
- Required layout:
  - left step rail
  - center editing canvas
  - right QA/status rail
  - sticky save/publish bar
- Required sections:
  - basics
  - taxonomy
  - media
  - summary and badges
  - booking basics
  - options
  - itinerary
  - meeting and pickup
  - inclusions and exclusions
  - important info
  - FAQs and policies
  - SEO and metadata
  - channel mapping
  - preview and QA
  - release

## Tour Preview

- Purpose: isolate preview from raw editing.
- Must show:
  - discovery card
  - homepage card
  - PDP desktop
  - PDP mobile
  - cart summary
  - checkout summary
  - blocker/warning summary

## Options Workspace

- Purpose: treat sellable variants as first-class products.
- Must show:
  - tour switcher
  - option summary cards or table
  - readiness and default/popular status
  - dedicated editor entry

## Option Editor

- Purpose: dedicated workflow for one option.
- Sections:
  - identity
  - sellable summary
  - pricing
  - schedule and availability
  - capacity rules
  - languages and guide mode
  - meeting override
  - add-ons and questions
  - policies
  - preview and release

## Categories, Destinations, Locations

- Purpose: governance pages for core master data.
- Scope:
  - browse and search
  - completeness summary
  - open legacy admin fallback if deeper edit workflow is still in storefront

## Media Library

- Purpose: shared visual asset control.
- Must show:
  - upload queue
  - media grid
  - dimensions and metadata
  - usage surfaces
  - hero suitability

## Reviews

- Purpose: curate featured and visible review inventory for merchandising.
- Must show:
  - moderation state
  - featured eligibility
  - rating and source summary

## Homepage

- Purpose: draft/live homepage control center.
- Must show:
  - hero controls
  - featured tours and reviews
  - destination ordering
  - readiness summary
  - publish and rollback actions

## Collections

- Purpose: curated collection governance surface for featured inventory.
- Must show:
  - featured tour cohort from homepage draft
  - high-demand cohort
  - high-quality cohort
  - QA-blocked watchlist
  - direct links into homepage control and tour studios

## Pricing Rules and Availability

- Purpose: operational posture for commercial controls.
- Must show:
  - pricing rule inventory and scope (global vs tour)
  - active/expiring rule posture
  - availability posture in rolling windows
  - per-tour inventory health signals

## Releases

- Purpose: publish lane and release decision surface.
- Must show:
  - ready / review / blocked lanes
  - release package cards
  - release notes and owners
  - links to entity studios and audit history

## Audit

- Purpose: serious operational history for strategic actions.
- Must show:
  - actor
  - entity
  - action
  - timestamp
  - source surface
  - diff availability

## Roles and Feature Flags

- Purpose: governance visibility and administrative control.
- Must show:
  - role matrix with member and capability counts
  - recent role assignment events
  - feature-flag rollout posture and allocation splits
  - conversion summary signals for live flags

## Settings

- Purpose: environment, integration, and platform metadata.
- Must show:
  - setting inventory with source and visibility
  - environment-backed vs database-backed posture
  - recent setting change history
  - gateway origin and guardrail context
