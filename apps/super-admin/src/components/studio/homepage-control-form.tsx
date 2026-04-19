'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';

import type { HomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';
import type { MediaPickerAsset } from '@/components/workspace/media-picker-field';
import {
  type HomepageMutationState,
  saveHomepageDraftAction,
} from '@/app/(protected)/homepage/actions';
import { MediaPickerField, MediaPickerMultiField } from '@/components/workspace/media-picker-field';

import { StudioSubmitButton } from './studio-submit-button';
import { asBoolean, asRecord, asString, asStringList } from './studio-data-helpers';

const initialState: HomepageMutationState = {
  status: 'idle',
  message: '',
};

const HOMEPAGE_BLOCK_TEMPLATES = [
  { type: 'hero', label: 'Hero' },
  { type: 'featured-tours', label: 'Featured tours' },
  { type: 'category-highlights', label: 'Category highlights' },
  { type: 'destination-highlights', label: 'Destination highlights' },
  { type: 'promo-banner', label: 'Promo banner' },
  { type: 'testimonial-review-rail', label: 'Testimonial / review rail' },
  { type: 'editorial-content', label: 'Editorial content' },
  { type: 'faq-block', label: 'FAQ block' },
  { type: 'cta-strip', label: 'CTA strip' },
  { type: 'media-collage', label: 'Media collage' },
  { type: 'stats-trust-strip', label: 'Stats / trust strip' },
] as const;

type HomepageBlockTemplateType = (typeof HOMEPAGE_BLOCK_TEMPLATES)[number]['type'];

interface HomepageBlockDraft {
  id: string;
  type: string;
  label: string;
  isVisible: boolean;
  orderIndex: number;
  content: Record<string, unknown>;
  layout: Record<string, unknown>;
  state: 'draft' | 'published';
  updatedAt?: string;
  updatedBy?: string;
}

interface HomepageDestinationDraft {
  id: string;
  name: string;
  slug: string;
  isVisible: boolean;
}

interface HomepageCategoryOption {
  id: string;
  name: string;
}

function asNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function joinOverrideLines(value: unknown) {
  if (!Array.isArray(value)) {
    return '';
  }

  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => {
      const tourId = typeof item.tourId === 'string' ? item.tourId.trim() : '';
      if (!tourId) {
        return null;
      }

      const include = asStringList(item.includeTourIds).join(',');
      const exclude = asStringList(item.excludeTourIds).join(',');
      return `${tourId}|include=${include}|exclude=${exclude}`;
    })
    .filter((line): line is string => Boolean(line))
    .join('\n');
}

function normalizeBlockOrder(blocks: HomepageBlockDraft[]) {
  return [...blocks]
    .sort((left, right) => left.orderIndex - right.orderIndex)
    .map((block, index) => ({ ...block, orderIndex: index }));
}

function moveItem<T>(items: T[], fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex || toIndex < 0 || toIndex >= items.length) {
    return items;
  }

  const next = [...items];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

function templateLabel(type: string) {
  return (
    HOMEPAGE_BLOCK_TEMPLATES.find((template) => template.type === type)?.label ?? 'Homepage block'
  );
}

function createTemplateBlock(
  type: HomepageBlockTemplateType,
  orderIndex: number
): HomepageBlockDraft {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    label: templateLabel(type),
    isVisible: true,
    orderIndex,
    content: {
      title: templateLabel(type),
      subtitle: '',
      body: '',
      ctaLabel: '',
      ctaHref: '',
      mediaUrl: '',
    },
    layout: {
      style: 'standard',
      columns: 1,
      variant: 'default',
    },
    state: 'draft',
    updatedAt: new Date().toISOString(),
    updatedBy: 'SeaLand staff',
  };
}

function normalizeBlockSnapshot(value: unknown, fallbackIndex: number): HomepageBlockDraft {
  const source = asRecord(value) ?? {};
  const content = asRecord(source.content) ?? {};
  const layout = asRecord(source.layout) ?? {};

  return {
    id:
      typeof source.id === 'string' && source.id.trim().length > 0
        ? source.id.trim()
        : `block-${fallbackIndex + 1}`,
    type:
      typeof source.type === 'string' && source.type.trim().length > 0
        ? source.type.trim()
        : 'editorial-content',
    label:
      typeof source.label === 'string' && source.label.trim().length > 0
        ? source.label.trim()
        : templateLabel(typeof source.type === 'string' ? source.type : 'editorial-content'),
    isVisible: asBoolean(source.isVisible, true),
    orderIndex: asNumber(source.orderIndex, fallbackIndex),
    content,
    layout,
    state: source.state === 'published' ? 'published' : 'draft',
    updatedAt: asString(source.updatedAt, new Date().toISOString()),
    updatedBy: asString(source.updatedBy, 'SeaLand staff'),
  };
}

function normalizeBlocksFromSnapshot(value: unknown): HomepageBlockDraft[] {
  if (!Array.isArray(value) || value.length === 0) {
    return [
      createTemplateBlock('hero', 0),
      createTemplateBlock('featured-tours', 1),
      createTemplateBlock('category-highlights', 2),
      createTemplateBlock('destination-highlights', 3),
      createTemplateBlock('testimonial-review-rail', 4),
      createTemplateBlock('cta-strip', 5),
    ];
  }

  return normalizeBlockOrder(value.map((item, index) => normalizeBlockSnapshot(item, index)));
}

function updateBlock(
  blocks: HomepageBlockDraft[],
  id: string,
  patch: Partial<HomepageBlockDraft>
): HomepageBlockDraft[] {
  return blocks.map((block) =>
    block.id === id
      ? { ...block, ...patch, updatedAt: new Date().toISOString(), updatedBy: 'SeaLand staff' }
      : block
  );
}

function updateBlockContent(
  blocks: HomepageBlockDraft[],
  id: string,
  patch: Record<string, unknown>
) {
  return blocks.map((block) =>
    block.id === id
      ? {
          ...block,
          content: { ...block.content, ...patch },
          updatedAt: new Date().toISOString(),
          updatedBy: 'SeaLand staff',
        }
      : block
  );
}

function joinUnknownLines(value: unknown) {
  return asStringList(value).join('\n');
}

function parseLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function toggleSelection(values: string[], id: string) {
  return values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
}

function StructuredBlockEditor({
  block,
  categories,
  destinations,
  tours,
  reviews,
  mediaAssets,
  onUpdate,
}: {
  block: HomepageBlockDraft;
  categories: HomepageCategoryOption[];
  destinations: HomepageDestinationDraft[];
  tours: Array<{ id: string; title: string; city: string; category: string }>;
  reviews: Array<{ id: string; userName: string; tourTitle: string; rating: number }>;
  mediaAssets?: MediaPickerAsset[];
  onUpdate: (patch: Record<string, unknown>) => void;
}) {
  const selectedTourIds = asStringList(block.content.tourIds);
  const selectedCategoryIds = asStringList(block.content.categoryIds);
  const selectedDestinationIds = asStringList(block.content.destinationIds);
  const selectedReviewIds = asStringList(block.content.reviewIds);

  if (block.type === 'featured-tours') {
    return (
      <div className="field field-span-full">
        <span className="inspector-label">Featured tour selector</span>
        <div className="selection-grid selection-grid-scroll">
          {tours.map((tour) => (
            <label key={tour.id} className="selection-card">
              <input
                type="checkbox"
                checked={selectedTourIds.includes(tour.id)}
                onChange={() => onUpdate({ tourIds: toggleSelection(selectedTourIds, tour.id) })}
              />
              <span className="selection-card-copy">
                <strong>{tour.title}</strong>
                <span>
                  {tour.city} · {tour.category}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'category-highlights') {
    return (
      <>
        <div className="field field-span-full">
          <span className="inspector-label">Category selector</span>
          <div className="selection-grid selection-grid-scroll">
            {categories.map((category) => (
              <label key={category.id} className="selection-card">
                <input
                  type="checkbox"
                  checked={selectedCategoryIds.includes(category.id)}
                  onChange={() =>
                    onUpdate({ categoryIds: toggleSelection(selectedCategoryIds, category.id) })
                  }
                />
                <span className="selection-card-copy">
                  <strong>{category.name}</strong>
                  <span>{category.id}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <label className="field">
          <span>Card style</span>
          <select
            value={asString(block.content.cardStyle, 'standard')}
            onChange={(event) => onUpdate({ cardStyle: event.target.value })}
          >
            <option value="standard">Standard</option>
            <option value="immersive">Immersive</option>
            <option value="compact">Compact</option>
          </select>
        </label>
      </>
    );
  }

  if (block.type === 'destination-highlights') {
    return (
      <div className="field field-span-full">
        <span className="inspector-label">Destination selector</span>
        <div className="selection-grid selection-grid-scroll">
          {destinations.map((destination) => (
            <label key={destination.id} className="selection-card">
              <input
                type="checkbox"
                checked={selectedDestinationIds.includes(destination.id)}
                onChange={() =>
                  onUpdate({
                    destinationIds: toggleSelection(selectedDestinationIds, destination.id),
                  })
                }
              />
              <span className="selection-card-copy">
                <strong>{destination.name}</strong>
                <span>/{destination.slug}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'testimonial-review-rail') {
    return (
      <div className="field field-span-full">
        <span className="inspector-label">Featured review selector</span>
        <div className="selection-grid selection-grid-scroll">
          {reviews.map((review) => (
            <label key={review.id} className="selection-card">
              <input
                type="checkbox"
                checked={selectedReviewIds.includes(review.id)}
                onChange={() =>
                  onUpdate({ reviewIds: toggleSelection(selectedReviewIds, review.id) })
                }
              />
              <span className="selection-card-copy">
                <strong>{review.userName}</strong>
                <span>
                  {review.tourTitle} · {review.rating}/5
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'faq-block') {
    return (
      <label className="field field-span-full">
        <span>FAQ entries</span>
        <textarea
          rows={5}
          value={joinUnknownLines(block.content.faqItems)}
          onChange={(event) => onUpdate({ faqItems: parseLines(event.target.value) })}
          placeholder="One FAQ item per line"
        />
      </label>
    );
  }

  if (block.type === 'stats-trust-strip') {
    return (
      <>
        <label className="field field-span-full">
          <span>Stat lines</span>
          <textarea
            rows={4}
            value={joinUnknownLines(block.content.statItems)}
            onChange={(event) => onUpdate({ statItems: parseLines(event.target.value) })}
            placeholder="One stat per line, e.g. 4.8/5 guest rating"
          />
        </label>
        <label className="field field-span-full">
          <span>Trust lines</span>
          <textarea
            rows={4}
            value={joinUnknownLines(block.content.trustItems)}
            onChange={(event) => onUpdate({ trustItems: parseLines(event.target.value) })}
            placeholder="One trust proof per line"
          />
        </label>
      </>
    );
  }

  if (block.type === 'media-collage') {
    return (
      <>
        <div className="field field-span-full">
          <MediaPickerMultiField
            name={`homepage-block-collage-${block.id}`}
            label="Collage media"
            defaultValue={joinUnknownLines(block.content.mediaUrls)}
            assets={mediaAssets}
            hint="Select multiple shared assets for the collage rail."
            onValueChange={(value) => onUpdate({ mediaUrls: value })}
          />
        </div>
        <label className="field">
          <span>Collage emphasis</span>
          <select
            value={asString(block.content.collageStyle, 'balanced')}
            onChange={(event) => onUpdate({ collageStyle: event.target.value })}
          >
            <option value="balanced">Balanced</option>
            <option value="hero-first">Hero first</option>
            <option value="mosaic">Mosaic</option>
          </select>
        </label>
      </>
    );
  }

  if (block.type === 'promo-banner' || block.type === 'cta-strip') {
    return (
      <label className="field">
        <span>Emphasis</span>
        <select
          value={asString(block.content.emphasis, 'standard')}
          onChange={(event) => onUpdate({ emphasis: event.target.value })}
        >
          <option value="standard">Standard</option>
          <option value="seasonal">Seasonal</option>
          <option value="urgent">Urgent</option>
        </select>
      </label>
    );
  }

  return null;
}

export function HomepageControlForm({
  workspace,
  mediaAssets,
  categories,
}: {
  workspace: HomepageMerchandisingWorkspace;
  mediaAssets?: MediaPickerAsset[];
  categories: HomepageCategoryOption[];
}) {
  const [state, formAction] = useActionState(saveHomepageDraftAction, initialState);
  const similarRules = asRecord(workspace.homepage.draftSnapshot?.similarExperienceRules);
  const strategyRaw = typeof similarRules?.strategy === 'string' ? similarRules.strategy : null;
  const fallbackModeRaw =
    typeof similarRules?.fallbackMode === 'string' ? similarRules.fallbackMode : null;
  const similarStrategy =
    strategyRaw === 'similarity-first' || strategyRaw === 'cross-sell' ? strategyRaw : 'balanced';
  const similarFallbackMode =
    fallbackModeRaw === 'most-booked' || fallbackModeRaw === 'manual'
      ? fallbackModeRaw
      : 'top-rated';
  const similarManualTourIds = asStringList(similarRules?.manualTourIds).join('\n');
  const similarOverrideRules = joinOverrideLines(similarRules?.overrides);

  const initialBlocks = useMemo(
    () => normalizeBlocksFromSnapshot(workspace.homepage.draftSnapshot?.blocks),
    [workspace.homepage.draftSnapshot?.blocks]
  );
  const [blocks, setBlocks] = useState<HomepageBlockDraft[]>(initialBlocks);
  const [newBlockType, setNewBlockType] = useState<HomepageBlockTemplateType>('hero');
  const [destinations, setDestinations] = useState<HomepageDestinationDraft[]>(
    workspace.destinations
  );
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(
    initialBlocks[0]?.id ?? null
  );

  useEffect(() => {
    setBlocks(initialBlocks);
  }, [initialBlocks]);

  useEffect(() => {
    setExpandedBlockId((current) => {
      if (current && initialBlocks.some((block) => block.id === current)) {
        return current;
      }

      return initialBlocks[0]?.id ?? null;
    });
  }, [initialBlocks]);

  useEffect(() => {
    setDestinations(workspace.destinations);
  }, [workspace.destinations]);

  const serializedBlocks = useMemo(() => JSON.stringify(normalizeBlockOrder(blocks)), [blocks]);
  const heroImageCount = workspace.draftHero.imageUrls.filter(
    (value) => value.trim().length > 0
  ).length;
  const metaFieldCount = [
    workspace.draftHero.metaTitle,
    workspace.draftHero.metaDescription,
  ].filter((value) => (value ?? '').trim().length > 0).length;
  const visibleBlockCount = blocks.filter((block) => block.isVisible).length;

  return (
    <form action={formAction} className="studio-form">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Homepage draft</span>
          <h2>Homepage controls</h2>
        </div>
      </div>

      <input type="hidden" name="homepageBlocks" value={serializedBlocks} />

      <section className="selection-section homepage-form-section">
        <div className="selection-section-head">
          <span className="inspector-label">Hero package</span>
          <p className="field-hint">
            Shape the first storefront impression with the lead title, media posture, and SEO copy
            that customer-facing surfaces will inherit.
          </p>
        </div>

        <div className="homepage-form-hero-layout">
          <div className="studio-form-grid homepage-form-hero-fields">
            <label className="field">
              <span>Hero title</span>
              <input
                type="text"
                name="heroTitle"
                defaultValue={workspace.draftHero.title}
                required
              />
            </label>

            <label className="field">
              <span>Hero subtitle</span>
              <input type="text" name="heroSubtitle" defaultValue={workspace.draftHero.subtitle} />
            </label>

            <label className="field">
              <span>Hero mode</span>
              <select name="imageMode" defaultValue={workspace.draftHero.imageMode}>
                <option value="category">Category rotation</option>
                <option value="custom">Custom image set</option>
                <option value="video">Video hero</option>
              </select>
            </label>

            <label className="field">
              <span>Gallery category</span>
              <input
                type="text"
                name="galleryCategory"
                defaultValue={workspace.draftHero.galleryCategory}
              />
            </label>

            <label className="field">
              <span>Preview state</span>
              <select name="previewState" defaultValue={workspace.draftHero.previewState ?? 'live'}>
                <option value="live">Live</option>
                <option value="draft">Draft</option>
              </select>
            </label>

            <label className="field field-span-full">
              <span>Hero video URL</span>
              <input
                type="text"
                name="videoUrl"
                defaultValue={workspace.draftHero.videoUrl ?? ''}
              />
            </label>

            <div className="field field-span-full">
              <MediaPickerMultiField
                name="imageUrls"
                label="Custom hero images"
                defaultValue={workspace.draftHero.imageUrls.join('\n')}
                assets={mediaAssets}
                hint="Use shared media for homepage hero rotations. These remain active even if hero mode changes later."
              />
            </div>

            <label className="field">
              <span>Meta title</span>
              <input
                type="text"
                name="metaTitle"
                defaultValue={workspace.draftHero.metaTitle ?? ''}
              />
            </label>

            <label className="field field-span-full">
              <span>Meta description</span>
              <textarea
                name="metaDescription"
                rows={3}
                defaultValue={workspace.draftHero.metaDescription ?? ''}
              />
            </label>
          </div>

          <aside className="homepage-form-hero-summary">
            <section className="homepage-form-summary-card">
              <span className="panel-kicker">Current draft posture</span>
              <h3>Storefront lead summary</h3>
              <p className="field-hint">
                Keep the hero package balanced before moving into block composition and release
                review.
              </p>
              <div className="homepage-form-summary-grid">
                <div>
                  <span>Mode</span>
                  <strong>{workspace.draftHero.imageMode}</strong>
                </div>
                <div>
                  <span>Preview state</span>
                  <strong>{workspace.draftHero.previewState ?? 'live'}</strong>
                </div>
                <div>
                  <span>Media assets</span>
                  <strong>{heroImageCount}</strong>
                </div>
                <div>
                  <span>SEO fields</span>
                  <strong>{metaFieldCount}/2</strong>
                </div>
              </div>
            </section>

            <section className="homepage-form-summary-card">
              <span className="panel-kicker">Editing scope</span>
              <h3>Draft coverage</h3>
              <ul className="homepage-form-summary-list">
                <li>{visibleBlockCount} visible homepage blocks in the current draft.</li>
                <li>
                  {workspace.pendingChanges.length} pending change items still differ from live.
                </li>
                <li>
                  {workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0} tours and{' '}
                  {workspace.homepage.draftSnapshot?.featuredReviewIds.length ?? 0} reviews are
                  currently merchandised.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </section>

      <section className="selection-section homepage-form-section">
        <div className="selection-section-head">
          <span className="inspector-label">Homepage blocks</span>
          <p className="field-hint">
            Add, duplicate, reorder, hide, and edit blocks with storefront-first templates.
          </p>
        </div>

        <div className="homepage-block-toolbar">
          <div>
            <span className="panel-kicker">Block composer</span>
            <h3>Build the homepage stack</h3>
            <p className="field-hint">
              Insert reusable blocks, then open each card to refine content, layout, and linked
              storefront media.
            </p>
          </div>

          <div className="inspector-actions">
            <label className="field">
              <span>Block template</span>
              <select
                value={newBlockType}
                onChange={(event) =>
                  setNewBlockType(event.target.value as HomepageBlockTemplateType)
                }
              >
                {HOMEPAGE_BLOCK_TEMPLATES.map((template) => (
                  <option key={template.type} value={template.type}>
                    {template.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="control-secondary-link"
              onClick={() =>
                setBlocks((prev) => {
                  const nextBlock = createTemplateBlock(newBlockType, prev.length);
                  setExpandedBlockId(nextBlock.id);
                  return normalizeBlockOrder([...prev, nextBlock]);
                })
              }
            >
              Add block
            </button>
          </div>
        </div>

        <div className="homepage-block-list">
          {blocks.map((block, index) => (
            <article
              key={block.id}
              className="workspace-panel studio-section homepage-block-panel"
              data-expanded={expandedBlockId === block.id ? 'true' : 'false'}
            >
              <div className="panel-head">
                <div className="homepage-block-heading">
                  <span className="panel-kicker">{block.type}</span>
                  <h3>{block.label}</h3>
                  <div className="homepage-block-summary">
                    <span>{block.isVisible ? 'Visible' : 'Hidden'}</span>
                    <span>{block.state === 'published' ? 'Published' : 'Draft'}</span>
                    <span>{asString(block.content.title, 'Untitled block')}</span>
                  </div>
                </div>
                <div className="inspector-actions">
                  <button
                    type="button"
                    className="control-secondary-link"
                    onClick={() =>
                      setExpandedBlockId((current) => (current === block.id ? null : block.id))
                    }
                    aria-expanded={expandedBlockId === block.id}
                  >
                    {expandedBlockId === block.id ? 'Collapse' : 'Open Editor'}
                  </button>
                  <button
                    type="button"
                    className="control-ghost-button"
                    onClick={() =>
                      setBlocks((prev) => {
                        if (index === 0) return prev;
                        const next = [...prev];
                        const current = next[index];
                        next[index] = next[index - 1];
                        next[index - 1] = current;
                        return normalizeBlockOrder(next);
                      })
                    }
                    disabled={index === 0}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className="control-ghost-button"
                    onClick={() =>
                      setBlocks((prev) => {
                        if (index === prev.length - 1) return prev;
                        const next = [...prev];
                        const current = next[index];
                        next[index] = next[index + 1];
                        next[index + 1] = current;
                        return normalizeBlockOrder(next);
                      })
                    }
                    disabled={index === blocks.length - 1}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="control-ghost-button"
                    onClick={() =>
                      setBlocks((prev) => {
                        const clone = {
                          ...block,
                          id: `${block.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                          label: `${block.label} (Copy)`,
                          orderIndex: prev.length,
                          state: 'draft' as const,
                          updatedAt: new Date().toISOString(),
                          updatedBy: 'SeaLand staff',
                        };
                        setExpandedBlockId(clone.id);
                        return normalizeBlockOrder([...prev, clone]);
                      })
                    }
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="control-ghost-button"
                    onClick={() =>
                      setBlocks((prev) => {
                        const next = normalizeBlockOrder(
                          prev.filter((item) => item.id !== block.id)
                        );

                        if (expandedBlockId === block.id) {
                          setExpandedBlockId(next[Math.min(index, next.length - 1)]?.id ?? null);
                        }

                        return next;
                      })
                    }
                    disabled={blocks.length <= 1}
                  >
                    Remove
                  </button>
                </div>
              </div>

              {expandedBlockId === block.id ? (
                <>
                  <div className="studio-form-grid">
                    <label className="field">
                      <span>Block label</span>
                      <input
                        type="text"
                        value={block.label}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlock(prev, block.id, { label: event.target.value })
                          )
                        }
                      />
                    </label>

                    <label className="field">
                      <span>Block type</span>
                      <select
                        value={block.type}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlock(prev, block.id, { type: event.target.value })
                          )
                        }
                      >
                        {HOMEPAGE_BLOCK_TEMPLATES.map((template) => (
                          <option key={template.type} value={template.type}>
                            {template.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="field">
                      <span>Block state</span>
                      <select
                        value={block.state}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlock(prev, block.id, {
                              state: event.target.value === 'published' ? 'published' : 'draft',
                            })
                          )
                        }
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                    </label>

                    <label className="studio-checkbox">
                      <input
                        type="checkbox"
                        checked={block.isVisible}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlock(prev, block.id, { isVisible: event.target.checked })
                          )
                        }
                      />
                      <span>Visible on homepage</span>
                    </label>

                    <label className="field">
                      <span>Title</span>
                      <input
                        type="text"
                        value={asString(block.content.title)}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlockContent(prev, block.id, { title: event.target.value })
                          )
                        }
                      />
                    </label>

                    <label className="field">
                      <span>Subtitle</span>
                      <input
                        type="text"
                        value={asString(block.content.subtitle)}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlockContent(prev, block.id, { subtitle: event.target.value })
                          )
                        }
                      />
                    </label>

                    <label className="field field-span-full">
                      <span>Body copy</span>
                      <textarea
                        rows={3}
                        value={asString(block.content.body)}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlockContent(prev, block.id, { body: event.target.value })
                          )
                        }
                      />
                    </label>

                    <label className="field">
                      <span>CTA label</span>
                      <input
                        type="text"
                        value={asString(block.content.ctaLabel)}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlockContent(prev, block.id, { ctaLabel: event.target.value })
                          )
                        }
                      />
                    </label>

                    <label className="field">
                      <span>CTA link</span>
                      <input
                        type="text"
                        value={asString(block.content.ctaHref)}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlockContent(prev, block.id, { ctaHref: event.target.value })
                          )
                        }
                      />
                    </label>

                    <div className="field field-span-full">
                      <MediaPickerField
                        name={`homepage-block-media-${block.id}`}
                        label="Media asset"
                        defaultValue={asString(block.content.mediaUrl)}
                        assets={mediaAssets}
                        hint="Assign shared media to this block instead of pasting detached URLs."
                        onValueChange={(value) =>
                          setBlocks((prev) =>
                            updateBlockContent(prev, block.id, { mediaUrl: value })
                          )
                        }
                      />
                    </div>

                    <label className="field">
                      <span>Layout style</span>
                      <select
                        value={asString(block.layout.style, 'standard')}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlock(prev, block.id, {
                              layout: { ...block.layout, style: event.target.value },
                            })
                          )
                        }
                      >
                        <option value="standard">Standard</option>
                        <option value="full-bleed">Full bleed</option>
                        <option value="split">Split</option>
                        <option value="compact">Compact</option>
                      </select>
                    </label>

                    <label className="field">
                      <span>Columns</span>
                      <input
                        type="number"
                        min={1}
                        max={6}
                        value={asNumber(block.layout.columns, 1)}
                        onChange={(event) =>
                          setBlocks((prev) =>
                            updateBlock(prev, block.id, {
                              layout: {
                                ...block.layout,
                                columns: Number(event.target.value) || 1,
                              },
                            })
                          )
                        }
                      />
                    </label>

                    <div className="field field-span-full">
                      <span className="inspector-label">Structured editor</span>
                      <p className="field-hint">
                        This block type uses dedicated storefront fields instead of a
                        one-size-fits-all content payload.
                      </p>
                    </div>
                    <StructuredBlockEditor
                      block={block}
                      categories={categories}
                      destinations={destinations}
                      tours={workspace.featuredTourCandidates.map((tour) => ({
                        id: tour.id,
                        title: tour.title,
                        city: tour.city,
                        category: tour.category,
                      }))}
                      reviews={workspace.featuredReviewCandidates.map((review) => ({
                        id: review.id,
                        userName: review.userName,
                        tourTitle: review.tourTitle,
                        rating: review.rating,
                      }))}
                      mediaAssets={mediaAssets}
                      onUpdate={(patch) =>
                        setBlocks((prev) => updateBlockContent(prev, block.id, patch))
                      }
                    />
                  </div>

                  <div className="workspace-panel studio-section homepage-block-preview">
                    <div className="panel-head">
                      <div>
                        <span className="panel-kicker">Preview</span>
                        <h4>Block output preview</h4>
                      </div>
                      <a
                        href={`${workspace.previewUrls.draft}#block-${block.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="panel-link"
                      >
                        Preview in homepage context
                      </a>
                    </div>
                    <div className="studio-fact-grid">
                      <div>
                        <span>Type</span>
                        <strong>{block.type}</strong>
                      </div>
                      <div>
                        <span>Visibility</span>
                        <strong>{block.isVisible ? 'Visible' : 'Hidden'}</strong>
                      </div>
                      <div>
                        <span>Title</span>
                        <strong>{asString(block.content.title, 'Untitled block')}</strong>
                      </div>
                      <div>
                        <span>Last edited</span>
                        <strong>{asString(block.updatedBy, 'SeaLand staff')}</strong>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <div className="studio-grid-two merchandising-selection-block homepage-selection-grid">
        <section className="selection-section homepage-form-section">
          <div className="selection-section-head">
            <span className="inspector-label">Featured tours</span>
            <p className="field-hint">
              Choose the tours that deserve homepage discovery placement in the next publish.
            </p>
          </div>

          <div className="selection-grid selection-grid-scroll">
            {workspace.featuredTourCandidates.map((tour) => (
              <label key={tour.id} className="selection-card">
                <input
                  type="checkbox"
                  name="featuredTourIds"
                  value={tour.id}
                  defaultChecked={tour.isSelected}
                />
                <span className="selection-card-copy">
                  <strong>{tour.title}</strong>
                  <span>
                    {tour.city} · {tour.category}
                  </span>
                  <small>
                    {tour.lifecycle} · {tour.optionsCount} options · {tour.priceBand}
                  </small>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="selection-section homepage-form-section">
          <div className="selection-section-head">
            <span className="inspector-label">Featured reviews</span>
            <p className="field-hint">
              Keep social proof curated with high-trust reviews and clean tour pairing.
            </p>
          </div>

          <div className="selection-grid selection-grid-scroll">
            {workspace.featuredReviewCandidates.map((review) => (
              <label key={review.id} className="selection-card">
                <input
                  type="checkbox"
                  name="featuredReviewIds"
                  value={review.id}
                  defaultChecked={review.isSelected}
                />
                <span className="selection-card-copy">
                  <strong>{review.userName}</strong>
                  <span>
                    {review.tourTitle} · {review.rating}/5
                  </span>
                  <small>
                    {review.sourceLabel} · {review.createdLabel}
                  </small>
                  <small>{review.excerpt}</small>
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <section className="selection-section homepage-form-section">
        <div className="selection-section-head">
          <span className="inspector-label">Destination order and visibility</span>
          <p className="field-hint">
            Reorder destination rows and decide which ones stay visible on the homepage.
          </p>
        </div>

        {destinations.map((destination) => (
          <input
            key={`order-${destination.id}`}
            type="hidden"
            name="destinationOrderIds"
            value={destination.id}
          />
        ))}

        {destinations
          .filter((destination) => destination.isVisible)
          .map((destination) => (
            <input
              key={`visible-${destination.id}`}
              type="hidden"
              name="visibleDestinationIds"
              value={destination.id}
            />
          ))}

        <div className="selection-grid selection-grid-compact selection-grid-scroll">
          {destinations.map((destination, index) => (
            <div key={destination.id} className="selection-card">
              <div className="selection-card-copy">
                <strong>{destination.name}</strong>
                <span>/{destination.slug}</span>
              </div>
              <div className="inspector-actions">
                <button
                  type="button"
                  className="control-ghost-button"
                  onClick={() => setDestinations((prev) => moveItem(prev, index, index - 1))}
                  disabled={index === 0}
                >
                  Up
                </button>
                <button
                  type="button"
                  className="control-ghost-button"
                  onClick={() => setDestinations((prev) => moveItem(prev, index, index + 1))}
                  disabled={index === destinations.length - 1}
                >
                  Down
                </button>
                <label className="studio-checkbox">
                  <input
                    type="checkbox"
                    checked={destination.isVisible}
                    onChange={(event) =>
                      setDestinations((prev) =>
                        prev.map((item) =>
                          item.id === destination.id
                            ? { ...item, isVisible: event.target.checked }
                            : item
                        )
                      )
                    }
                  />
                  <span>Visible</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="selection-section homepage-form-section">
        <div className="selection-section-head">
          <span className="inspector-label">Similar experience rules</span>
          <p className="field-hint">
            Author storefront recommendation logic and set explicit per-tour include/exclude
            overrides.
          </p>
        </div>

        <div className="studio-form-grid">
          <label className="field">
            <span>Strategy</span>
            <select name="similarStrategy" defaultValue={similarStrategy}>
              <option value="balanced">Balanced similarity</option>
              <option value="similarity-first">Similarity-first</option>
              <option value="cross-sell">Cross-sell expansion</option>
            </select>
          </label>

          <label className="field">
            <span>Fallback mode</span>
            <select name="similarFallbackMode" defaultValue={similarFallbackMode}>
              <option value="top-rated">Top rated</option>
              <option value="most-booked">Most booked</option>
              <option value="manual">Manual list</option>
            </select>
          </label>

          <label className="field">
            <span>Max items</span>
            <input
              type="number"
              name="similarMaxItems"
              min={1}
              max={12}
              defaultValue={asNumber(similarRules?.maxItems, 6)}
            />
          </label>

          <label className="field">
            <span>Minimum rating</span>
            <input
              type="number"
              name="similarMinRating"
              min={0}
              max={5}
              step="0.1"
              defaultValue={asNumber(similarRules?.minimumRating, 4)}
            />
          </label>

          <label className="field">
            <span>Price tolerance (%)</span>
            <input
              type="number"
              name="similarPriceTolerancePct"
              min={0}
              max={100}
              defaultValue={asNumber(similarRules?.priceTolerancePct, 35)}
            />
          </label>

          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="similarRequireSameCity"
              defaultChecked={asBoolean(similarRules?.requireSameCity, true)}
            />
            <span>Require same city</span>
          </label>

          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="similarRequireSharedCategory"
              defaultChecked={asBoolean(similarRules?.requireSharedCategory, true)}
            />
            <span>Require shared category</span>
          </label>

          <label className="field field-span-full">
            <span>Manual tour ids</span>
            <textarea
              name="similarManualTourIds"
              rows={4}
              defaultValue={similarManualTourIds}
              placeholder="One tour id per line"
            />
          </label>

          <label className="field field-span-full">
            <span>Override rules</span>
            <textarea
              name="similarOverrideRules"
              rows={5}
              defaultValue={similarOverrideRules}
              placeholder="tourId|include=tourA,tourB|exclude=tourC"
            />
          </label>
        </div>
      </section>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="inspector-actions">
        <StudioSubmitButton idleLabel="Save homepage draft" pendingLabel="Saving draft..." />
      </div>
    </form>
  );
}
