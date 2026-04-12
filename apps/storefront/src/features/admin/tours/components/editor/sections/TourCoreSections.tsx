'use client';

import { type FieldErrors } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminDurationBuilder,
  AdminListBuilder,
  AdminMediaCollectionField,
  AdminMediaField,
  AdminRichTextEditor,
  AdminSlugGenerator,
  AdminValidationSummary,
} from '@/features/admin/shared/components';
import { TourAddonsBuilder } from '@/features/admin/tours/components/editor/TourAddonsBuilder';
import { TourBookingQuestionsBuilder } from '@/features/admin/tours/components/editor/TourBookingQuestionsBuilder';
import { TourGuideLanguagesBuilder } from '@/features/admin/tours/components/editor/TourGuideLanguagesBuilder';
import type { ProductState } from '@/features/admin/tours/components/editor/tour-editor-config';

type UpdateProduct = <K extends keyof ProductState>(key: K, value: ProductState[K]) => void;
type UpdateProductState = (updater: (prev: ProductState) => ProductState) => void;

type EntityOption = {
  id?: string;
  value?: string;
  name?: string;
  label?: string;
  slug?: string;
};

function linesToList(value: string) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function listToLines(items?: string[]) {
  return (items ?? []).filter(Boolean).join('\n');
}

export function TourBasicsSection({
  availableCategories,
  fallbackCategories,
  onChange,
  product,
  validationErrors,
}: {
  availableCategories: EntityOption[];
  fallbackCategories: EntityOption[];
  onChange: UpdateProduct;
  product: ProductState;
  validationErrors: FieldErrors<ProductState>;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <AdminValidationSummary
          errors={validationErrors}
          title="Fix these tour fields before saving or publishing."
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-title">Title</Label>
        <Input
          id="tour-title"
          value={product.title}
          onChange={(event) => onChange('title', event.target.value)}
          placeholder="Bosphorus Sunset Cruise"
        />
      </div>
      <div className="space-y-2">
        <AdminSlugGenerator
          value={product.slug}
          sourceText={product.title}
          onChange={(slug) => onChange('slug', slug)}
          label="Slug"
          placeholder="bosphorus-sunset-cruise"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-ref">Reference code</Label>
        <Input
          id="tour-ref"
          value={product.refCode}
          onChange={(event) => onChange('refCode', event.target.value)}
          placeholder="SLD-001"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-category">Category</Label>
        <Select value={product.category} onValueChange={(value) => onChange('category', value)}>
          <SelectTrigger id="tour-category">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {(availableCategories.length > 0 ? availableCategories : fallbackCategories).map(
              (category) => (
                <SelectItem
                  key={category.id ?? category.value}
                  value={category.id ?? category.value ?? ''}
                >
                  {category.name ?? category.label}
                </SelectItem>
              )
            )}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-status">Status</Label>
        <Select value={product.status} onValueChange={(value) => onChange('status', value)}>
          <SelectTrigger id="tour-status">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <AdminDurationBuilder
          value={product.duration}
          onChange={(duration) => onChange('duration', duration)}
          label="Duration"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-pricing-type">Pricing type</Label>
        <Select
          value={product.pricingType}
          onValueChange={(value) => onChange('pricingType', value as ProductState['pricingType'])}
        >
          <SelectTrigger id="tour-pricing-type">
            <SelectValue placeholder="Select pricing type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PER_PERSON">Per person</SelectItem>
            <SelectItem value="PER_HOUR">Per hour</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-base-price">Base price</Label>
        <Input
          id="tour-base-price"
          type="number"
          value={product.basePrice}
          onChange={(event) => onChange('basePrice', Number(event.target.value))}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-adult-price">Adult price</Label>
        <Input
          id="tour-adult-price"
          type="number"
          value={product.adultPrice}
          onChange={(event) => onChange('adultPrice', Number(event.target.value))}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-child-price">Child price</Label>
        <Input
          id="tour-child-price"
          type="number"
          value={product.childPrice}
          onChange={(event) => onChange('childPrice', Number(event.target.value))}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-infant-price">Infant price</Label>
        <Input
          id="tour-infant-price"
          type="number"
          value={product.infantPrice}
          onChange={(event) => onChange('infantPrice', Number(event.target.value))}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-ota-price">OTA price</Label>
        <Input
          id="tour-ota-price"
          type="number"
          value={product.otaPrice ?? 0}
          onChange={(event) => onChange('otaPrice', Number(event.target.value))}
        />
      </div>
    </div>
  );
}

export function TourMediaSection({
  onChange,
  product,
}: {
  onChange: UpdateProduct;
  product: ProductState;
}) {
  return (
    <div className="space-y-4">
      <AdminMediaField
        label="Cover image"
        value={product.mainImage}
        onChange={(value) => onChange('mainImage', value)}
        helperText="Choose the primary image used on cards, hero sections, and the PDP."
        pickerTitle="Choose tour cover image"
        pickerDescription="Select the main visual that represents this tour across the storefront."
        showUrlFallback={false}
      />
      <AdminMediaCollectionField
        label="Gallery"
        value={product.gallery}
        onChange={(gallery) => onChange('gallery', gallery)}
        helperText="Select multiple gallery images and keep their order aligned with the public PDP."
        pickerTitle="Choose tour gallery images"
        pickerDescription="Select and reorder the gallery images that appear in the tour detail experience."
        showUrlFallback={false}
      />
      <div className="space-y-2">
        <Label htmlFor="tour-video">Landscape video URL</Label>
        <Input
          id="tour-video"
          value={product.videoUrl}
          onChange={(event) => onChange('videoUrl', event.target.value)}
          placeholder="https://youtube.com/..."
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-vertical-video">Vertical video URL</Label>
        <Input
          id="tour-vertical-video"
          value={product.verticalVideo ?? ''}
          onChange={(event) => onChange('verticalVideo', event.target.value)}
          placeholder="https://..."
        />
      </div>
    </div>
  );
}

export function TourDescriptionSection({
  onChange,
  product,
}: {
  onChange: UpdateProduct;
  product: ProductState;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="tour-short-description">Short description</Label>
        <Textarea
          id="tour-short-description"
          rows={4}
          value={product.shortDesc}
          onChange={(event) => onChange('shortDesc', event.target.value)}
          placeholder="Short marketing summary for cards and listings"
        />
      </div>
      <AdminRichTextEditor
        value={product.fullDesc}
        onChange={(html) => onChange('fullDesc', html)}
        label="Full description"
        helperText="The detailed description shown on the tour detail page. Use formatting to structure your content."
        placeholder="Write a compelling description of the tour experience..."
        showCount
      />
    </div>
  );
}

export function TourLocationsSection({
  locationsList,
  onChange,
  product,
}: {
  locationsList: EntityOption[];
  onChange: UpdateProduct;
  product: ProductState;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="tour-location">Primary location</Label>
        <Select
          value={product.locations?.[0] ?? '__none__'}
          onValueChange={(value) => onChange('locations', value === '__none__' ? [] : [value])}
        >
          <SelectTrigger id="tour-location">
            <SelectValue placeholder="No linked location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">No linked location</SelectItem>
            {locationsList.map((location) => (
              <SelectItem
                key={location.id ?? location.slug ?? location.name}
                value={location.id ?? ''}
              >
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {locationsList.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {locationsList.map((location) => (
            <Badge key={location.id ?? location.slug ?? location.name} variant="secondary">
              {location.name}
              {product.locations?.[0] === location.id ? ' • selected' : ''}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function TourHighlightsSection({
  onChange,
  product,
}: {
  onChange: UpdateProduct;
  product: ProductState;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <AdminListBuilder
        items={product.highlights}
        onChange={(items) => onChange('highlights', items)}
        label="Highlights"
        placeholder="e.g., Stunning Bosphorus views"
        helperText="Key selling points shown on PDP and cards"
      />
      <AdminListBuilder
        items={product.inclusions}
        onChange={(items) => onChange('inclusions', items)}
        label="Inclusions"
        placeholder="e.g., Free soft drinks"
        helperText="What guests receive"
      />
      <AdminListBuilder
        items={product.exclusions}
        onChange={(items) => onChange('exclusions', items)}
        label="Exclusions"
        placeholder="e.g., Gratuities"
        helperText="What guests do not receive"
      />
    </div>
  );
}

export function TourContentSection({
  onChangeState,
  product,
}: {
  onChangeState: UpdateProductState;
  product: ProductState;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tour-cancellation">Cancellation</Label>
          <Input
            id="tour-cancellation"
            value={product.tourContent?.aboutActivity.cancellation ?? ''}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                tourContent: {
                  ...prev.tourContent!,
                  aboutActivity: {
                    ...prev.tourContent!.aboutActivity,
                    cancellation: event.target.value,
                  },
                },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-ticket-type">Ticket type</Label>
          <Input
            id="tour-ticket-type"
            value={product.tourContent?.aboutActivity.ticketType ?? ''}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                tourContent: {
                  ...prev.tourContent!,
                  aboutActivity: {
                    ...prev.tourContent!.aboutActivity,
                    ticketType: event.target.value,
                  },
                },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-confirmation">Confirmation</Label>
          <Input
            id="tour-confirmation"
            value={product.tourContent?.aboutActivity.confirmation ?? ''}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                tourContent: {
                  ...prev.tourContent!,
                  aboutActivity: {
                    ...prev.tourContent!.aboutActivity,
                    confirmation: event.target.value,
                  },
                },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-pickup-copy">Pickup summary</Label>
          <Input
            id="tour-pickup-copy"
            value={product.tourContent?.aboutActivity.pickup ?? ''}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                tourContent: {
                  ...prev.tourContent!,
                  aboutActivity: {
                    ...prev.tourContent!.aboutActivity,
                    pickup: event.target.value,
                  },
                },
              }))
            }
          />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tour-what-to-bring">What to bring</Label>
          <Textarea
            id="tour-what-to-bring"
            rows={6}
            value={listToLines(product.tourContent?.important.whatToBring)}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                tourContent: {
                  ...prev.tourContent!,
                  important: {
                    ...prev.tourContent!.important,
                    whatToBring: linesToList(event.target.value),
                  },
                },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-know-before-go">Know before you go</Label>
          <Textarea
            id="tour-know-before-go"
            rows={6}
            value={listToLines(product.tourContent?.important.knowBeforeYouGo)}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                tourContent: {
                  ...prev.tourContent!,
                  important: {
                    ...prev.tourContent!.important,
                    knowBeforeYouGo: linesToList(event.target.value),
                  },
                },
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}

export function TourRulesSection({
  onChangeState,
  product,
}: {
  onChangeState: UpdateProductState;
  product: ProductState;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="tour-not-suitable">Not suitable for</Label>
        <Textarea
          id="tour-not-suitable"
          rows={6}
          value={listToLines(product.rules.notSuitable)}
          onChange={(event) =>
            onChangeState((prev) => ({
              ...prev,
              rules: { ...prev.rules, notSuitable: linesToList(event.target.value) },
            }))
          }
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-know-before-text">Policy notes</Label>
        <Textarea
          id="tour-know-before-text"
          rows={6}
          value={product.rules.knowBefore}
          onChange={(event) =>
            onChangeState((prev) => ({
              ...prev,
              rules: { ...prev.rules, knowBefore: event.target.value },
            }))
          }
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-pet-policy">Pet policy</Label>
        <Input
          id="tour-pet-policy"
          value={product.rules.petPolicy}
          onChange={(event) =>
            onChangeState((prev) => ({
              ...prev,
              rules: { ...prev.rules, petPolicy: event.target.value },
            }))
          }
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tour-refund-policy">Refund policy</Label>
        <Input
          id="tour-refund-policy"
          value={product.rules.refundPolicy}
          onChange={(event) =>
            onChangeState((prev) => ({
              ...prev,
              rules: { ...prev.rules, refundPolicy: event.target.value },
            }))
          }
        />
      </div>
    </div>
  );
}

export function TourVisibilitySection({
  featuredCount,
  onChange,
  onChangeState,
  product,
}: {
  featuredCount: number;
  onChange: UpdateProduct;
  onChangeState: UpdateProductState;
  product: ProductState;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="outline">{product.status || 'draft'}</Badge>
        <Badge variant="secondary">
          {featuredCount} featured tour{featuredCount === 1 ? '' : 's'}
        </Badge>
        {product.id ? <Badge variant="outline">Tour ID: {product.id.slice(0, 8)}</Badge> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div>
            <p className="text-sm font-medium">Featured on site</p>
            <p className="text-muted-foreground text-xs">
              Highlight this tour in homepage and merchandising surfaces.
            </p>
          </div>
          <Switch
            checked={product.isFeatured ?? false}
            onCheckedChange={(checked) => onChange('isFeatured', Boolean(checked))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-season-mode">Season mode</Label>
          <Input
            id="tour-season-mode"
            value={product.business.seasonMode}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                business: { ...prev.business, seasonMode: event.target.value },
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}

export function TourLogisticsSection({
  onChangeState,
  product,
}: {
  onChangeState: UpdateProductState;
  product: ProductState;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tour-transport">Transport</Label>
          <Input
            id="tour-transport"
            value={product.logistics.transport}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                logistics: { ...prev.logistics, transport: event.target.value },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-guide">Guide label</Label>
          <Input
            id="tour-guide"
            value={product.logistics.guide}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                logistics: { ...prev.logistics, guide: event.target.value },
              }))
            }
          />
        </div>
      </div>
      <TourGuideLanguagesBuilder
        value={product.guideInfo}
        onChange={(guideInfo) =>
          onChangeState((prev) => ({
            ...prev,
            guideInfo,
            logistics: {
              ...prev.logistics,
              guideLangs: guideInfo.supportedLangs
                .map((language) => language.language.trim())
                .filter(Boolean)
                .join(', '),
            },
          }))
        }
      />
    </div>
  );
}

export function TourBookingSection({
  onChange,
  product,
}: {
  onChange: UpdateProduct;
  product: ProductState;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="tour-important-info">Important info</Label>
        <Textarea
          id="tour-important-info"
          rows={5}
          value={listToLines(product.importantInfo)}
          onChange={(event) => onChange('importantInfo', linesToList(event.target.value))}
          placeholder="One important note per line"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <TourBookingQuestionsBuilder
          value={product.bookingQuestions ?? []}
          onChange={(value) => onChange('bookingQuestions', value)}
        />
        <TourAddonsBuilder
          value={product.addons ?? []}
          onChange={(value) => onChange('addons', value)}
        />
      </div>
    </div>
  );
}

export function TourOperationsSection({
  availableToursCount,
  onChange,
  onChangeState,
  product,
}: {
  availableToursCount: number;
  onChange: UpdateProduct;
  onChangeState: UpdateProductState;
  product: ProductState;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tour-viator-id">Viator ID</Label>
          <Input
            id="tour-viator-id"
            value={product.business.viatorId}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                business: { ...prev.business, viatorId: event.target.value },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-gyg-id">GYG ID</Label>
          <Input
            id="tour-gyg-id"
            value={product.business.gygId}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                business: { ...prev.business, gygId: event.target.value },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-comm-amir">Commission Amir</Label>
          <Input
            id="tour-comm-amir"
            value={product.business.commAmir}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                business: { ...prev.business, commAmir: event.target.value },
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-comm-aziz">Commission Aziz</Label>
          <Input
            id="tour-comm-aziz"
            value={product.business.commAziz}
            onChange={(event) =>
              onChangeState((prev) => ({
                ...prev,
                business: { ...prev.business, commAziz: event.target.value },
              }))
            }
          />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr,1fr,auto]">
        <div className="space-y-2">
          <Label htmlFor="tour-custom-tag">Custom tag</Label>
          <Input
            id="tour-custom-tag"
            value={product.customTag ?? ''}
            onChange={(event) => onChange('customTag', event.target.value)}
            placeholder="Best seller"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-combo-ids">Combo tour IDs</Label>
          <Input
            id="tour-combo-ids"
            value={(product.comboTourIds ?? []).join(', ')}
            onChange={(event) =>
              onChange(
                'comboTourIds',
                event.target.value
                  .split(',')
                  .map((item) => Number(item.trim()))
                  .filter((value) => Number.isFinite(value) && value > 0)
              )
            }
            placeholder="12, 14, 27"
          />
        </div>
        <div className="flex items-end">
          <div className="flex items-center gap-3 rounded-lg border px-4 py-2">
            <span className="text-sm">Group combo</span>
            <Switch
              checked={product.isGroupCombo ?? false}
              onCheckedChange={(checked) => onChange('isGroupCombo', Boolean(checked))}
            />
          </div>
        </div>
      </div>
      <p className="text-muted-foreground text-sm">
        {availableToursCount} tours available for cross-linking and combo setup.
      </p>
    </div>
  );
}
