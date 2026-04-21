# SeaLand Super-Admin — GYG-Style Tours & Options UI/UX Specification

## Purpose

This document defines the **target UI/UX, information architecture, flow, field structure, and implementation behavior** for the SeaLand super-admin **tour/product creation** and **option creation** experience.

The target is:

- **GYG-style structure and flow**
- adapted to **SeaLand branding, tokens, and control-plane design system**
- with **product-first authoring**
- with **option authoring grouped and categorized exactly like GYG**
- while remaining compatible with SeaLand’s own long-term admin architecture

This is the source-of-truth specification for redesigning the **“add tours/products”** and **“add options”** experience.

---

# 1. Final confirmed direction

## 1.1 Fidelity target

The new experience should be:

- **GYG-style in structure, grouping, categorization, step sequence, and interaction flow**
- but visually adapted to:
  - SeaLand brand tokens
  - SeaLand control-plane shell
  - SeaLand dark sidebar / premium admin language

It should **not** be a literal clone of GYG branding, colors, or identity.

## 1.2 Core decision

SeaLand will adopt the **longer GYG-style product-first wizard**, not the earlier simplified shell-first flow.

That means the authoring model should behave like:

1. Create / edit **product**
2. Complete structured product sections
3. Add/manage **options**
4. Complete structured option steps
5. Return to product and continue overall readiness

## 1.3 IA fidelity decision

The **grouping and categorization should follow GYG as closely as possible**.

That applies to:
- parent product sections
- option sections
- progress navigation
- step names
- field grouping
- instructional help
- examples panels
- save/continue behavior
- left mini progress card

## 1.4 Super-admin shell decision

The experience should also mimic these GYG patterns:
- left supplier-like sidebar
- left progress card inside product/option creation
- wizard flow
- save and exit
- continue / save and continue
- back to product
- examples/help panels
- “customizable” style info badges
- structured instructional blocks

---

# 2. Source references from uploaded files

This spec is grounded in the uploaded GYG screenshots and extracted field references, including:

- **Option setup** patterns such as guide materials, skip-the-line logic, and duration/validity setup
- **Meeting point or pickup** flows including multiple address entry, arrival timing, pickup timing, and transportation type
- **Availability & Pricing** patterns including schedule separation, price categories, and expanded traveler classes
- **Food & Drinks** structure including meal type, format, drinks, and dietary restrictions
- **Extra information** structure including not suitable for, not allowed, must bring, and pre-booking notes
- **Keyword taxonomy** using a large master controlled list
- **Transfer transportation types** including vehicle and transport taxonomy

These uploaded references make it clear that the target system is **heavily structured**, with strong controlled taxonomies and step-driven forms, rather than a loose freeform admin.

---

# 3. Product vs option authoring model

## 3.1 New rule for this project

For this redesign, the **editor grouping must follow GYG**.

That means the authoring experience should not force an artificial internal separation that makes the UI feel unlike GYG.

Instead:

- **Product** uses GYG-like product sections
- **Option** uses GYG-like option steps
- SeaLand-specific data contracts should be mapped underneath that experience

## 3.2 Practical ownership model

Even though the UI grouping follows GYG, implementation should still keep a sane internal model:

### Product should primarily own
- product category
- AI content creator
- main information
- locations
- keywords
- inclusions
- extra information
- photos
- options list / option management

### Option should primarily own
- option title/setup
- meeting point or pickup
- connectivity settings
- availability & pricing
- cut-off

This is both GYG-like and practical for SeaLand.

---

# 4. Global UX principles

## 4.1 Use GYG workflow rhythm
The experience should feel:
- sequential
- instructional
- progressive
- guided
- operationally safe

## 4.2 High structure, low ambiguity
Prefer:
- checklists
- radio groups
- controlled lists
- structured examples
- predefined taxonomies
- guided input

Over:
- freeform text
- overly open schemas
- generic CMS editing patterns

## 4.3 Consistent left-anchored flow
Each create/edit experience should visually follow this layout:

### Left rail
- local progress card
- completion status
- step list
- current step highlight
- back to product / back to list

### Main content column
- section title
- instructional text
- fields
- examples/help content
- save/continue actions

## 4.4 Familiar action pattern
Actions should follow GYG-style structure:
- `Save and exit`
- `Continue`
- `Save and continue`
- `Back`
- `Back to product`

---

# 5. App shell and page layout

## 5.1 Overall shell
Keep the SeaLand app shell, but make it behave more like GYG supply flow.

### Required outer structure
- left dark admin sidebar
- top utility/header strip
- content area with centered narrow wizard column
- generous whitespace
- consistent footer/help placement if needed

## 5.2 Sidebar
Use SeaLand’s dark sidebar styling, but keep GYG-like clarity:
- Home
- Create
- Manage
- Bookings
- Performance
- Reviews
- Finance
- other future modules

No over-styled icons or oversized cards in the sidebar.

## 5.3 Wizard width
Use a relatively narrow creation column, close to GYG:
- progress card left
- main form content center/right
- examples/help areas inline or right-aligned where useful

This should feel more focused than the current wide studio layouts.

---

# 6. Product creation IA — exact GYG-style grouping

The product flow should be grouped exactly in this family of sections:

1. Product category
2. AI content creator
3. Main information
4. Locations
5. Keywords
6. Inclusions
7. Extra information
8. Photos
9. Options

These should appear in the left progress card and behave as sequential checkpoints.

---

# 7. Product section-by-section specification

## 7.1 Product category
Purpose:
- classify product type
- determine downstream rules and visibility
- align with GYG-style activity/product taxonomy

### UX
- structured selection
- searchable if needed
- selection explains downstream form behavior

### Behavior
Changing category should warn if later step data may be invalidated.

---

## 7.2 AI content creator
Purpose:
- optional structured AI-assisted drafting step
- should feel like guided enrichment, not the core editor

### UX
- optional step
- can generate draft content suggestions
- should not own final truth automatically

### Rules
- AI can prefill fields
- human admin reviews and confirms

---

## 7.3 Main information
This should closely follow the GYG product main-info pattern.

### Include
- title
- subtitle/short intro
- main description / overview
- product-level general descriptors
- general audience-facing positioning
- possibly duration-facing product text where GYG groups it here

### Rules
- structured hints
- examples for quality writing
- validation on title length and description quality
- inline guidance like GYG

---

## 7.4 Locations
Purpose:
- main destination / city / area classification
- storefront geographic relevance

### Include
- primary destination
- city/region mapping
- possibly landmark relevance
- structured location lookup

### Rules
- use structured location selection where possible
- not raw text unless necessary

---

## 7.5 Keywords
Purpose:
- discovery and search relevance
- category enrichment

### Confirmed requirement
SeaLand should use the **huge GYG-like master taxonomy** rather than a reduced list.

### UX
- searchable multi-select
- selected count
- advanced keyword search
- grouped taxonomy categories if possible

### Behavior
- support large controlled list
- avoid freeform keyword entry in v1

---

## 7.6 Inclusions
Purpose:
- what is included in the product

### Include
- structured inclusions
- food/drinks handling
- meal type
- meal format
- drinks included
- dietary restriction support

### Confirmed requirement
This should mirror the uploaded food/inclusion structure closely.

### Food & drink structure
Support:
- Is food included?
- Meal type:
  - breakfast
  - lunch
  - dinner
  - brunch
  - lunch or dinner depending on start time
  - full meal
  - food tasting
  - cooking class
  - buffet
  - snack
  - picnic
  - packed meal
  - BBQ
- Format
- Drinks included
- Dietary restrictions:
  - diabetic
  - egg-free
  - gluten-free
  - halal
  - keto
  - kosher
  - lactose-free
  - low-carb
  - nut-free
  - pescatarian
  - seafood/fish-free
  - vegan
  - vegetarian

### UX
- customizable section label if needed
- structured radio/checkbox combinations
- progressive disclosure when “food included” = yes

---

## 7.7 Extra information
Purpose:
- structured pre-booking restrictions and practical notes

### Confirmed requirement
This should follow the uploaded GYG structure closely.

### Include
- who is this activity not suitable for?
- what’s not allowed?
- what mandatory items must the customer bring?
- know before you go
- emergency contact field
- what information needs to appear on the voucher?

### Taxonomy model
Use large controlled searchable sets for:
- not suitable for
- not allowed
- must bring

Use text areas for:
- know before you go
- voucher notes
- emergency / support instructions

### UX
- strong instructional copy
- searchable structured selectors
- optional helper text like GYG

---

## 7.8 Photos
Purpose:
- GYG-like instructional media authoring

### Confirmed requirement
SeaLand media authoring should copy GYG’s photo step closely.

### Include
- requirements panel
- examples panel
- visual do/don’t guidance
- upload area
- thumbnail list/grid
- reorder controls
- delete controls
- ownership/copyright confirmation
- minimum count guidance
- quality hints

### UX
This step should be much more instructional than the current SeaLand uploader.

### Requirements behavior
- enforce minimum image count
- landscape guidance
- format guidance
- inappropriate content warnings
- no watermarks/logos/license plate rules if desired
- image review checklist styling like GYG

---

## 7.9 Options
Purpose:
- option management at the product level

### Include
- add booking options to your product
- option list cards
- edit option CTA
- create new option CTA
- continue CTA
- structured explanation of what options are

### Option list cards should show
- title
- reference code
- option ID
- status
- booking engine / acceptance posture
- cut-off time
- type
- edit option action

### UX
Keep this page very close to the GYG “Add booking options(s) to your product” pattern.

---

# 8. Option authoring IA — exact GYG-style grouping

Each option should use this exact step family:

1. Option setup
2. Meeting point or pickup
3. Connectivity settings
4. Availability & Pricing
5. Cut-off

Additionally, some sub-flows inside Availability & Pricing should follow the GYG stepped pattern:
- Schedule
- Pricing Categories
- Capacity
- Price
- Add-ons (optional)

---

# 9. Option step-by-step specification

## 9.1 Option setup
Purpose:
- define the option identity and setup characteristics

### Include
- option title
- option reference code
- option description
- maximum group size
- languages
- add guide materials
- is this a private activity?
- skip-the-line
- wheelchair accessibility
- duration or validity

### Confirmed requirement
This should match the GYG structure and grouping.

### Guide materials
Support:
- audio guides and headphones
- information booklets
- languages for each guide material

### Skip-the-line
Support:
- skip the line to get tickets
- skip the line through a separate entrance
- skip the line through express security check
- skip the line through express elevators

### Duration or validity
Support:
- lasts for a specific duration
- valid for a period of time from date booked
- valid for a period of time from first activation
- valid on the date booked

### Languages
This section should still follow GYG grouping, but SeaLand may internally store:
- live/in-person
- audio
- written guide material mapping

### UX
- examples panel
- inline validation
- helper notice for option title consistency
- customizable badges when relevant

---

## 9.2 Meeting point or pickup
Purpose:
- configure the logistics mode and exact logistics details

### Confirmed requirement
SeaLand must support **both meeting point and pickup flows**, exactly as GYG-style UI does.

### Critical confirmed change
The earlier SeaLand global pickup zone model is removed.

SeaLand should now follow the GYG-style logistics model.

### Mode selection
- customers go to the starting point themselves
- customers get picked up

### Meeting point flow
Support:
- multiple addresses
- address entry via “Add address”
- descriptive meeting point text
- optional meeting point picture
- arrival timing
- drop-off logic

### Pickup flow
Support:
- pickup service configuration
- area-based or pickup-location-list style flows
- pickup timing
- pickup confirmation expectations
- usual pickup timing
- descriptive pickup text
- drop-off
- transportation type

### Transportation taxonomy
Use GYG-style transport type taxonomy, including entries from the uploaded references such as:
- bike
- segway
- electric bike
- mountain bike
- motorcycle
- scooter
- car
- limousine
- jeep / SUV
- van
- bus / coach
- electric car
- vintage car
- black cab
- sailboat
- ferry
- gondola
- duck boat
- sightseeing cruise
- water taxi
- jetski
- riverboat
- kayak
- raft
- catamaran
- speedboat
- yacht
- canoe
- paddleboard
- surfboard
- submarine
- glass bottom boat
- lake cruise
- airboat
- train
- tram
- subway
- helicopter
- airplane
- balloon
- cable car
- quad ATV
- pedicab / rickshaw
- horse carriage
- camel
- snowmobile
- sled
- tuk tuk
- golf cart
- on foot
- horse
- trolley
- and other uploaded variants

### Multiple address handling
Multiple meeting point addresses should be supported exactly like GYG-style entry.

### UX
- big mode-switch radio group
- explanatory copy
- structured add-area / add-address flows
- save and exit / continue actions
- narrow main wizard format

---

## 9.3 Connectivity settings
Purpose:
- keep the GYG grouping present in the option wizard

### SeaLand meaning
For now this can hold:
- internal operational setup
- any integration-facing flags if present
- acceptance posture
- engine behavior
- related configuration needed before availability/pricing

### UX
Even if SeaLand uses different internal semantics later, this step should still exist in the flow to stay GYG-like.

---

## 9.4 Availability & Pricing
Purpose:
- configure schedule, pricing categories, capacity, price, and add-ons

### Confirmed requirement
Keep the same separation as GYG.

That means this step must branch into sub-steps:

1. Schedule
2. Pricing Categories
3. Capacity
4. Price
5. Add-ons (optional)

### 9.4.1 Schedule
Support GYG-style setup:
- schedule name
- start date
- end date optional
- regular weekly schedule
- add time slot per day
- create regular time slots
- exceptions / alternative operating hours
- add date

### Note
This section should feel like GYG’s structured schedule builder.

### 9.4.2 Pricing categories
Support expanded pricing categories, including:
- adult
- child
- youth
- senior
- student
- student EU citizens
- military
- EU citizens
- any other structured categories needed

### 9.4.3 Capacity
Support GYG-style capacity logic:
- per slot where relevant
- per schedule when applicable
- operational caps

### 9.4.4 Price
Support:
- price per person
- price per group/vehicle
- and SeaLand-required variants as internal basis if needed

### 9.4.5 Add-ons
Add-ons should live here as GYG does.

Support:
- optional add-ons
- structured selection
- pricing behavior connected to the option

---

## 9.5 Cut-off
Purpose:
- define booking acceptance cut-off

### Confirmed requirement
Cut-off stays as its own dedicated step.

### Include
- default cut-off time
- optional last-minute booking behavior
- per-slot cut-off override if required by GYG-like structure

### UX
- simple select input
- radio yes/no for time-slot overrides
- explanatory microcopy

---

# 10. Field taxonomy and controlled vocabularies

## 10.1 Keywords
Use the huge GYG-like master taxonomy.
Do not reduce it for v1.

## 10.2 Extra information
Use the large controlled vocabularies for:
- not suitable for
- not allowed
- must bring

## 10.3 Food & drink
Use structured meal/dietary restriction taxonomies.

## 10.4 Transportation
Use structured pickup/drop-off transport taxonomy.

## 10.5 Pricing categories
Use expanded traveler/eligibility categories.

## 10.6 Guide materials
Use structured guide-material and material-language mapping.

---

# 11. Progress card specification

## 11.1 Product progress card
The product left progress card should show:
- completion bar
- section list
- completion icons
- active section highlight
- collapsed/expanded states if needed

### Sections
- Product category
- AI content creator
- Main information
- Locations
- Keywords
- Inclusions
- Extra information
- Photos
- Options

## 11.2 Option progress card
The option left progress card should show:
- completion bar
- back to product CTA
- current option name/new option
- steps:
  - Option setup
  - Meeting point or pickup
  - Connectivity settings
  - Availability & Pricing
  - Cut-off

### UX tone
This card should feel almost identical in behavior to GYG, but use SeaLand tokens.

---

# 12. Visual design adaptation for SeaLand

## 12.1 What should stay GYG-like
- overall layout logic
- wizard proportions
- section ordering
- form grouping
- instructional feel
- examples/help cards
- progress card structure
- save and continue patterns
- content spacing style
- light content area focus

## 12.2 What should become SeaLand
- sidebar branding
- core token palette
- typeface choices if already standardized
- status chips
- shell chrome
- admin iconography where appropriate
- spacing refinements from SeaLand design system

## 12.3 Color adaptation
Keep the form area bright and calm like GYG.
Do not over-apply SeaLand dark surfaces into the main wizard body.

Recommended adaptation:
- SeaLand dark sidebar stays
- main wizard surface becomes light neutral
- SeaLand accent replaces GYG blue/orange identity where appropriate
- interactive focus states remain strong and readable

---

# 13. Component-level implementation guidance

## 13.1 Product wizard components
Create or standardize components for:
- `ProductProgressCard`
- `ProductSectionShell`
- `InstructionBlock`
- `ExamplePanel`
- `TaxonomyMultiSelect`
- `PhotoRequirementsPanel`
- `PhotoUploaderGrid`
- `OptionListCard`
- `WizardFooterActions`

## 13.2 Option wizard components
Create or standardize:
- `OptionProgressCard`
- `OptionStepShell`
- `OptionSetupForm`
- `MeetingPickupFlow`
- `ScheduleBuilder`
- `PricingCategoryBuilder`
- `CapacityBuilder`
- `PriceBuilder`
- `AddonsBuilder`
- `CutoffBuilder`

## 13.3 Shared control patterns
Use reusable admin controls for:
- searchable controlled lists
- structured radios
- step footers
- informational callouts
- inline examples
- expandable help blocks
- add-address / add-date flows

---

# 14. Validation behavior

## 14.1 General rule
Validation should behave like GYG:
- visible
- inline
- field-specific
- instructional

## 14.2 Product validation
Each product section should show completion state based on required data.

## 14.3 Option validation
Each option step should block “continue” when required minimums are missing.

Examples:
- option title missing
- schedule missing
- meeting/pickup not configured
- no pricing basis/price data
- cut-off not selected if required

## 14.4 Helpful validation copy
Use human instructional text, not raw technical errors.

---

# 15. Media authoring behavior

## 15.1 Required interaction model
The photos step should support:
- drag and drop
- upload button
- grid thumbnails
- reorder actions
- delete actions
- image count management
- instructional examples
- legal confirmation checkbox

## 15.2 Visual structure
The page should include:
- intro text
- requirements list
- examples gallery
- uploader
- managed photo list
- confirmation checkbox
- save / continue footer

This is intentionally much richer than a basic media library picker.

---

# 16. Responsive behavior

## 16.1 Desktop
Primary target.
Keep the classic:
- left progress card
- central content column
- optional right examples/help content

## 16.2 Laptop / smaller desktop
Allow:
- progress card stays visible
- content narrows
- help/examples may collapse or move lower

## 16.3 Tablet
- progress card may collapse into a top progress section
- main content remains sequential

## 16.4 Mobile
This is not the primary target for super-admin, but it should still degrade cleanly.

---

# 17. Migration guidance from current SeaLand admin

## 17.1 Replace current mixed studio IA
The current SeaLand admin should be remapped to this GYG-like flow.

That means replacing mixed sections such as:
- generic content groups
- mixed pricing/logistics tabs
- product/option ownership confusion
- overly custom admin layouts that feel unlike GYG

## 17.2 Product remapping
Current product data should be regrouped into:
- Product category
- AI content creator
- Main information
- Locations
- Keywords
- Inclusions
- Extra information
- Photos
- Options

## 17.3 Option remapping
Current option data should be regrouped into:
- Option setup
- Meeting point or pickup
- Connectivity settings
- Availability & Pricing
- Cut-off

## 17.4 Remove earlier SeaLand-only deviations
Remove or refactor earlier custom decisions that conflict with the new GYG-style target, especially:
- global pickup zone module
- non-GYG option grouping
- simplified option-step structures
- non-GYG media authoring behavior

---

# 18. UX do / don’t rules

## Do
- mirror GYG flow closely
- use structured taxonomies
- keep the wizard calm and narrow
- preserve save and continue rhythm
- show completion visually
- use instructional copy generously
- support multi-address meeting point entry
- support both meeting point and pickup
- keep availability/pricing separated exactly like GYG

## Don’t
- collapse everything into one giant form
- move pricing back to the product page
- simplify the option flow so much that it stops feeling like GYG
- reduce the controlled taxonomy system
- revert media to a plain uploader
- reintroduce global pickup zones
- invent a different information architecture for “efficiency”

---

# 19. Final target experience

When finished, the SeaLand super-admin “add tours/products” and “add options” experience should feel like:

- a **SeaLand-branded GYG-style supplier product builder**
- highly structured
- step-driven
- instructional
- taxonomy-rich
- operationally safe
- visually calm
- much more consistent than the current mixed studio UI

It should be obvious to an operator that:
- products are built through a guided catalog flow
- options are configured through a guided operational flow
- pricing, logistics, and scheduling are structured and safe
- media and extra information are enriched through controlled editorial steps
- the whole journey feels like a premium supplier platform, not a generic admin form

---

# 20. Deliverables expected from implementation

The implementation should produce:

1. a GYG-style product creation/edit experience in SeaLand branding
2. a GYG-style option creation/edit wizard in SeaLand branding
3. product progress card
4. option progress card
5. structured taxonomies wired into SeaLand admin
6. GYG-style photos authoring flow
7. meeting point and pickup flows modeled like GYG
8. availability & pricing split into the same substructure as GYG
9. cut-off as dedicated option step
10. a field-by-field migration path from current SeaLand admin data to this grouped model

This document is the final reference specification for that work.
