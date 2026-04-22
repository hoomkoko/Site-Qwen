# PRODUCT_WIZARD_CREATE_VS_EDIT_FIX_REPORT

## 1. Root Cause

The super-admin product flow was still modeling `create-new-product` as a normal `TourStudioSection`.

That leaked into multiple layers:

- the editable wizard section registry
- progress-card step ordering
- completion state logic
- workspace onboarding step mapping
- `/tours/new` rendering, which reused the full editor form in create mode
- post-create redirect logic, which sent the user back into `?section=create-new-product`

Because of that, existing products still behaved as if the pre-creation entry step were part of the editable wizard.

## 2. Files Changed

- `apps/super-admin/src/components/studio/new-product-entry-form.tsx`
- `apps/super-admin/src/components/studio/new-product-entry-form.test.tsx`
- `apps/super-admin/src/components/studio/new-tour-shell-wizard.tsx`
- `apps/super-admin/src/app/(protected)/tours/actions.ts`
- `apps/super-admin/src/components/studio/tour-studio-sections.ts`
- `apps/super-admin/src/components/studio/tour-studio-section-cards.ts`
- `apps/super-admin/src/components/studio/tour-studio-completion.ts`
- `apps/super-admin/src/components/studio/tour-studio-completion.test.ts`
- `apps/super-admin/src/components/studio/tour-studio-editor-form.tsx`
- `apps/super-admin/src/components/studio/tour-studio-editor-form.test.tsx`
- `apps/super-admin/src/components/studio/tour-studio-tab-defs.ts`
- `apps/super-admin/src/components/studio/tour-studio-ownership.ts`
- `apps/super-admin/src/components/studio/tour-studio-workspace.tsx`
- `packages/validation/src/index.ts`

## 3. UX Change Summary

The flow is now split into two modes.

### Create entry

`/tours/new` now renders a dedicated `NewProductEntryForm`.

It only shows:

- product language
- product category
- intro copy
- activity review process side panel
- Back / Continue

It no longer renders the normal editable wizard or the normal wizard progress card.

### Product wizard

Existing products now open directly into the editable wizard.

The wizard step model now starts at:

1. Main information
2. Locations
3. Keywords
4. Inclusions
5. Extra information
6. Photos
7. Options

`Create a new product` is no longer part of the editable progress card or editable route flow.

## 4. Create Flow Result

Validated in-browser against the live `npm run dev` stack.

Observed result:

1. Open `/tours/new`
2. See only the create-entry screen
3. Select product language
4. Select product category
5. Click `Continue`
6. Product record is created
7. Redirect lands on `/tours/{id}?section=main-information`
8. The resulting wizard progress starts at `Main information`

Additional implementation detail:

- creation validation was updated so the shell can be created from language + category only
- destination and location remain part of the later `Locations` wizard step

## 5. Edit Flow Result

Validated in-browser against the live dev stack using the newly created product.

Observed result:

1. Open `/tours/{id}`
2. Land directly in the normal product wizard
3. Active step is `Main information`
4. Progress card labels are:
   - `Main information`
   - `Locations`
   - `Keywords`
   - `Inclusions`
   - `Extra information`
   - `Photos`
   - `Options`
5. `Create a new product` does not appear anywhere in the editable flow

## 6. Validation Results

### Automated

- `npx vitest run src/components/studio/tour-studio-completion.test.ts src/components/studio/tour-studio-editor-form.test.tsx src/components/studio/new-product-entry-form.test.tsx`
  - passed
- `npm run lint --workspace @sealand/super-admin`
  - passed
- `npm run build --workspace @sealand/super-admin`
  - passed
- `npx playwright test tests/e2e/smoke.spec.ts`
  - passed
- `npx playwright test tests/e2e/accessibility.spec.ts`
  - passed

### Targeted browser validation

A direct Playwright browser script validated:

- create-entry screen renders correctly
- continue creates a product
- redirect lands in `Main information`
- editable progress card starts at `Main information`
- reopening the created product does not show the create-entry step

## 7. Follow-up Risks

- The browser validation covered the create-vs-edit split specifically, not the full end-to-end authoring journey across all product steps.
- The new browser validation created a draft test product in the connected environment.
- The editable wizard still preserves language/category through hidden fields during update; if those fields later need explicit editing, that should be implemented as a separate, intentional UX decision rather than reintroducing the mixed wizard.
