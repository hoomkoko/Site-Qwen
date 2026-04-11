'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import type { FieldErrors } from 'react-hook-form';
import { AlertCircle, CheckCircle, Search, XCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  AdminChangeHistoryPanel,
  AdminEntityCompleteness,
  AdminMediaField,
  AdminValidationSummary,
} from '@/features/admin/shared/components';
import type { AdminEntityCompletenessReport } from '@/features/admin/shared/lib/entity-completeness';
import type { PostEditorTabKey } from '@/features/admin/posts/components/editor/PostEditorLayout';
import type {
  Block,
  FaqItem,
  PostData,
} from '@/features/admin/posts/components/editor/post-editor-config';
import type {
  PostCheckStatus,
  PostDiagnosticCheck,
  PostDiagnostics,
} from '@/features/admin/posts/components/editor/post-editor-diagnostics';

function renderScoreBadge(score: PostCheckStatus) {
  switch (score) {
    case 'good':
      return (
        <Badge className="border-green-300 bg-green-50 text-green-700" variant="outline">
          Good
        </Badge>
      );
    case 'ok':
      return (
        <Badge className="border-amber-300 bg-amber-50 text-amber-700" variant="outline">
          OK
        </Badge>
      );
    default:
      return (
        <Badge className="border-red-300 bg-red-50 text-red-700" variant="outline">
          Needs Improvement
        </Badge>
      );
  }
}

function renderDiagnosticChecks(checks: PostDiagnosticCheck[]) {
  return (
    <div className="grid gap-3">
      {checks.map((check) => (
        <div
          key={check.label}
          className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900">{check.label}</p>
            <p className="mt-1 text-sm text-slate-600">{check.detail}</p>
          </div>
          {renderScoreBadge(check.status)}
        </div>
      ))}
    </div>
  );
}

type UpdatePost = <K extends keyof PostData>(key: K, value: PostData[K]) => void;

export function buildPostTabContent({
  blocks,
  diagnostics,
  formErrors,
  handlePreview,
  isSlugLocked,
  post,
  setIsSlugLocked,
  updatePost,
  updateSlug,
  userName,
}: {
  blocks: Block[];
  diagnostics: PostDiagnostics;
  formErrors: FieldErrors<PostData>;
  handlePreview: () => void;
  isSlugLocked: boolean;
  post: PostData;
  setIsSlugLocked: (checked: boolean) => void;
  updatePost: UpdatePost;
  updateSlug: (value: string) => void;
  userName?: string | null;
}): Partial<Record<PostEditorTabKey, ReactNode>> {
  const SeoStatusIcon =
    diagnostics.seoScore === 'good'
      ? CheckCircle
      : diagnostics.seoScore === 'ok'
        ? AlertCircle
        : XCircle;
  const ReadabilityStatusIcon =
    diagnostics.readabilityScore === 'good'
      ? CheckCircle
      : diagnostics.readabilityScore === 'ok'
        ? AlertCircle
        : XCircle;

  return {
    seo: (
      <>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-slate-100 p-2 text-slate-600">
                <Search className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">SEO health</p>
                <p className="text-muted-foreground text-sm">
                  {diagnostics.seoChecks.length} launch checks reviewed for this draft.
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <SeoStatusIcon className="size-4 text-slate-600" />
              {renderScoreBadge(diagnostics.seoScore)}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-slate-100 p-2 text-slate-600">
                <ReadabilityStatusIcon className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">Readability</p>
                <p className="text-muted-foreground text-sm">
                  {diagnostics.readabilityChecks.length} readability checks tracked for this draft.
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <ReadabilityStatusIcon className="size-4 text-slate-600" />
              {renderScoreBadge(diagnostics.readabilityScore)}
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">SEO checklist</p>
            <div className="mt-4">{renderDiagnosticChecks(diagnostics.seoChecks)}</div>
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">Readability checklist</p>
            <div className="mt-4">{renderDiagnosticChecks(diagnostics.readabilityChecks)}</div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="focus-keyphrase">Focus keyphrase</Label>
            <Input
              id="focus-keyphrase"
              className="mt-2"
              value={post.focus_keyphrase}
              onChange={(event) => updatePost('focus_keyphrase', event.target.value)}
              placeholder="Main keyword for this post"
            />
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="canonical-url">Canonical URL</Label>
            <Input
              id="canonical-url"
              className="mt-2"
              value={post.canonical_url}
              onChange={(event) => updatePost('canonical_url', event.target.value)}
              placeholder="https://www.sealandtrip.com/blog/..."
            />
          </div>
        </div>

        <div className="bg-card rounded-lg border p-5 shadow-sm">
          <Label htmlFor="meta-description">Meta description</Label>
          <Textarea
            id="meta-description"
            className="mt-2"
            value={post.meta_description}
            onChange={(event) => updatePost('meta_description', event.target.value)}
            placeholder="Short, search-friendly summary for search engines and social previews"
            rows={4}
          />
          <p className="text-muted-foreground mt-2 text-xs">
            {post.meta_description.length}/160 characters
          </p>
        </div>
      </>
    ),
    media: (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="bg-card rounded-lg border p-5 shadow-sm">
          <AdminMediaField
            label="Featured image"
            value={post.image}
            onChange={(image) => updatePost('image', image)}
            helperText="Choose the primary image used on article cards and the public blog detail page."
            pickerTitle="Choose featured image"
            pickerDescription="Select the featured image used for this post across blog surfaces."
            showUrlFallback={false}
          />
        </div>

        <div className="bg-card rounded-lg border p-5 shadow-sm">
          <AdminMediaField
            label="Open Graph image"
            value={post.og_image}
            onChange={(image) => updatePost('og_image', image)}
            helperText="Choose the social/share image used when this article is previewed outside the site."
            pickerTitle="Choose Open Graph image"
            pickerDescription="Select the social image that should represent this post."
            showUrlFallback={false}
          />
        </div>
      </div>
    ),
    metadata: (
      <>
        <AdminValidationSummary
          errors={formErrors}
          title="Fix these post fields before saving or publishing."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="post-title">Post title</Label>
            <Input
              id="post-title"
              className="mt-2"
              value={post.title}
              onChange={(event) => updatePost('title', event.target.value)}
              placeholder="Enter post title"
            />
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="post-slug">Slug</Label>
              <div className="text-muted-foreground flex items-center gap-2 text-xs">
                <span>Auto-generate</span>
                <Switch
                  checked={isSlugLocked}
                  onCheckedChange={(checked) => setIsSlugLocked(Boolean(checked))}
                />
              </div>
            </div>
            <Input
              id="post-slug"
              className="mt-2"
              value={post.slug}
              onChange={(event) => updateSlug(event.target.value)}
              placeholder="post-slug"
            />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">Author</p>
            <p className="mt-2 text-sm text-slate-600">{post.author || userName || 'Admin'}</p>
            <p className="mt-3 text-xs text-slate-500">
              Author assignment comes from the saved post record or the signed-in editor.
            </p>
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="post-date">Publish date</Label>
            <Input
              id="post-date"
              className="mt-2"
              type="date"
              value={post.date}
              onChange={(event) => updatePost('date', event.target.value)}
            />
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="post-status">Status</Label>
            <Select value={post.status} onValueChange={(value) => updatePost('status', value)}>
              <SelectTrigger id="post-status" className="mt-2">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="post-categories">Categories</Label>
            <Input
              id="post-categories"
              className="mt-2"
              value={post.categories.join(', ')}
              onChange={(event) =>
                updatePost(
                  'categories',
                  event.target.value
                    .split(',')
                    .map((value) => value.trim())
                    .filter(Boolean)
                )
              }
              placeholder="Travel, Istanbul, Tips"
            />
          </div>
          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="cornerstone-toggle">Cornerstone article</Label>
              <Switch
                id="cornerstone-toggle"
                checked={post.is_cornerstone}
                onCheckedChange={(checked) => updatePost('is_cornerstone', Boolean(checked))}
              />
            </div>
            <p className="text-muted-foreground mt-3 text-sm">
              Highlight this article as foundational evergreen content.
            </p>
          </div>
        </div>
      </>
    ),
    preview: (
      <div className="flex flex-col gap-4">
        <div className="bg-card rounded-lg border p-6 shadow-sm">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Publish blockers</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {diagnostics.publishErrors.length}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {diagnostics.publishErrors[0] || 'No blocking issues detected.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Editorial warnings</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {diagnostics.publishWarnings.length}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {diagnostics.publishWarnings[0] || 'No editorial warnings right now.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Reading profile</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {diagnostics.estimatedReadingMinutes} min
              </p>
              <p className="mt-2 text-sm text-slate-600">{diagnostics.wordCount} words detected.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="outline">{post.status || 'draft'}</Badge>
              <h2 className="text-3xl font-semibold text-slate-900">
                {post.title || 'Untitled post'}
              </h2>
              <p className="text-muted-foreground text-sm">
                {post.author || 'Admin'} • {post.date || 'No publish date set'}
              </p>
            </div>
            {post.title.trim() ? (
              <Button variant="outline" onClick={handlePreview}>
                Open browser preview
              </Button>
            ) : null}
          </div>

          {post.image ? (
            <div className="mt-6 overflow-hidden rounded-2xl border">
              <Image
                src={post.image}
                alt={post.title || 'Post preview image'}
                width={1400}
                height={840}
                className="h-72 w-full object-cover"
              />
            </div>
          ) : null}

          {post.meta_description ? (
            <p className="mt-6 max-w-3xl text-base text-slate-600">{post.meta_description}</p>
          ) : null}

          {post.categories.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {post.categories.map((category) => (
                <Badge key={category} variant="secondary">
                  {category}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="mt-8 space-y-6">
            {blocks.length > 0 ? (
              blocks.map((block, index) => {
                if (block.type === 'text') {
                  return (
                    <p
                      key={index}
                      className="text-base leading-7 whitespace-pre-wrap text-slate-700"
                    >
                      {block.value.text || 'Empty text block'}
                    </p>
                  );
                }

                if (block.type === 'heading') {
                  const level = Number(block.value.level || 2);
                  const headingClassName =
                    level === 1
                      ? 'text-3xl'
                      : level === 2
                        ? 'text-2xl'
                        : level === 3
                          ? 'text-xl'
                          : 'text-lg';
                  return (
                    <div key={index} className={`font-semibold text-slate-900 ${headingClassName}`}>
                      {block.value.text || 'Untitled heading'}
                    </div>
                  );
                }

                if (block.type === 'image' && block.value.url) {
                  return (
                    <div key={index} className="overflow-hidden rounded-xl border">
                      <Image
                        src={block.value.url}
                        alt={block.value.alt || `Content image ${index + 1}`}
                        width={1200}
                        height={720}
                        className="h-80 w-full object-cover"
                      />
                    </div>
                  );
                }

                if (
                  (block.type === 'gallery' || block.type === 'slider') &&
                  block.value.images?.length
                ) {
                  return (
                    <div
                      key={index}
                      className={`grid gap-3 ${block.type === 'slider' ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}
                    >
                      {block.value.images.map((url: string, imageIndex: number) => (
                        <div
                          key={`${url}-${imageIndex}`}
                          className="overflow-hidden rounded-xl border"
                        >
                          <Image
                            src={url}
                            alt={`${block.type} image ${imageIndex + 1}`}
                            width={1200}
                            height={720}
                            className="h-56 w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  );
                }

                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={index}
                      className="border-l-4 border-slate-300 pl-4 text-lg text-slate-700 italic"
                    >
                      <p>{block.value.text || 'Empty quote block'}</p>
                      {block.value.author ? (
                        <footer className="text-muted-foreground mt-2 text-sm not-italic">
                          {block.value.author}
                        </footer>
                      ) : null}
                    </blockquote>
                  );
                }

                if (block.type === 'list') {
                  return (
                    <ul key={index} className="list-disc space-y-2 pl-6 text-slate-700">
                      {(block.value.items || []).map((item: string, itemIndex: number) => (
                        <li key={itemIndex}>{item || 'Empty list item'}</li>
                      ))}
                    </ul>
                  );
                }

                if (block.type === 'faq') {
                  return (
                    <div key={index} className="space-y-3">
                      {(block.value.items || []).map((item: FaqItem, itemIndex: number) => (
                        <div key={itemIndex} className="rounded-xl border p-4">
                          <p className="font-medium text-slate-900">
                            {item.q || 'Untitled question'}
                          </p>
                          <p className="mt-2 text-sm text-slate-600">
                            {item.a || 'No answer added yet.'}
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                }

                return (
                  <div
                    key={index}
                    className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm"
                  >
                    {block.type} block configured with {Object.keys(block.value || {}).length}{' '}
                    field(s).
                  </div>
                );
              })
            ) : (
              <div className="text-muted-foreground rounded-xl border border-dashed p-10 text-center">
                No preview content yet. Add some blocks in the editor tab.
              </div>
            )}
          </div>
        </div>
      </div>
    ),
  };
}

export function PostEditorInspectorPanel({
  canReadAudit,
  diagnostics,
  post,
  postCompleteness,
  blocksCount,
}: {
  canReadAudit: boolean;
  diagnostics: PostDiagnostics;
  post: PostData;
  postCompleteness: AdminEntityCompletenessReport;
  blocksCount: number;
}) {
  return (
    <div className="flex flex-col gap-4">
      <AdminEntityCompleteness
        report={postCompleteness}
        title="Production readiness"
        description="Keep the article publishable with all critical editorial fields in place."
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">Editorial snapshot</p>
        <div className="mt-4 space-y-3">
          {[
            ['Status', post.status || 'draft'],
            ['Words', String(diagnostics.wordCount)],
            ['Reading time', `${diagnostics.estimatedReadingMinutes} min`],
            ['Blocks', String(blocksCount)],
            ['Warnings', String(diagnostics.publishWarnings.length)],
            ['Blockers', String(diagnostics.publishErrors.length)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-medium text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {canReadAudit && post.id ? (
        <AdminChangeHistoryPanel
          targetType="Post"
          targetId={post.id}
          entityLabel={post.title || 'post'}
          description="Recent save, publish, and delete actions recorded for this post."
        />
      ) : null}
    </div>
  );
}

export function PostEditorFooter({
  canPublish,
  handlePreview,
  handlePublish,
  handleSave,
  isSaving,
  isPublished,
}: {
  canPublish: boolean;
  handlePreview: () => void;
  handlePublish: () => void;
  handleSave: () => void;
  isSaving: boolean;
  isPublished: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-900">
          Finish the editorial pass at the bottom.
        </p>
        <p className="text-sm text-slate-500">
          Save the draft, preview it in the browser, or publish once blockers are cleared.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={handlePreview}>
          Preview
        </Button>
        <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save draft'}
        </Button>
        <Button size="sm" onClick={handlePublish} disabled={!canPublish}>
          {isPublished ? 'Update' : 'Publish'}
        </Button>
      </div>
    </div>
  );
}
