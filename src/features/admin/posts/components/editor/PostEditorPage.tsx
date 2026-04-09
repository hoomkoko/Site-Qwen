'use client';

import { useEffect, useState, useCallback, Suspense, useRef, useMemo, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { postsApi, locationsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ImageIcon,
  Search,
  CheckCircle,
  AlertCircle,
  XCircle,
  X,
} from 'lucide-react';
import {
  PostEditorLayout,
  type PostEditorTabKey,
} from '@/features/admin/posts/components/editor/PostEditorLayout';
import {
  blockTypes,
  defaultPost,
  slugifyPostTitle,
  type Block,
  type PostData,
} from '@/features/admin/posts/components/editor/post-editor-config';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PostEditorPage({ initialSlug }: { initialSlug?: string | null } = {}) {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          Loading...
        </div>
      }
    >
      <AddPostPageContent initialSlug={initialSlug} />
    </Suspense>
  );
}

function AddPostPageContent({ initialSlug }: { initialSlug?: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin, loading } = useAuth();
  const [post, setPost] = useState<PostData>(defaultPost());
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [seoResults] = useState<any[]>([]);
  const [readResults] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<PostEditorTabKey>('editor');
  const [originalSlug, setOriginalSlug] = useState('');
  const [isSlugLocked, setIsSlugLocked] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const lastSavedRef = useRef<string>('');
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [locationsList, setLocationsList] = useState<any[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) return;

    locationsApi
      .list()
      .then((res) => setLocationsList(Array.isArray(res) ? res : res.locations || []))
      .catch(() => setLocationsList([]));

    const editSlug = initialSlug || params.get('slug') || params.get('id');
    if (editSlug) {
      postsApi
        .get(editSlug)
        .then((res: any) => {
          const found = res.post || res;
          if (found) {
            setOriginalSlug(found.slug || editSlug);
            setIsSlugLocked(false);
            setPost({
              ...defaultPost(),
              ...found,
              canonical_url: found.canonicalUrl || '',
              og_image: found.ogImage || '',
              categories: Array.isArray(found.categories)
                ? found.categories
                : (found.categories || '')
                    .split(',')
                    .map((c: string) => c.trim())
                    .filter(Boolean),
            });
            try {
              const parsed = JSON.parse(found.content || '[]');
              setBlocks(Array.isArray(parsed) ? parsed : []);
            } catch {
              setBlocks([]);
            }
          }
        })
        .catch(() => {
          toast('Post not found', 'error');
        });
    }
  }, [user, isAdmin, initialSlug, loading, params]);

  const updatePost = useCallback(
    (key: keyof PostData, value: any) => {
      setSaveStatus('unsaved');
      setPost((prev) => {
        const updated = { ...prev, [key]: value };
        if (key === 'title' && isSlugLocked) {
          updated.slug = slugifyPostTitle(String(value));
        }
        return updated;
      });
    },
    [isSlugLocked]
  );

  const updateSlug = useCallback(
    (value: string) => {
      setIsSlugLocked(false);
      updatePost('slug', value);
    },
    [updatePost]
  );

  const addBlock = useCallback((type: Block['type']) => {
    const blockMap: Record<Block['type'], any> = {
      text: { text: '' },
      heading: { text: '', level: 2 },
      image: { url: '', alt: '' },
      gallery: { images: [] },
      slider: { images: [] },
      quote: { text: '', author: '' },
      list: { items: [''] },
      faq: { items: [{ q: '', a: '' }] },
    };

    setBlocks((prev) => [...prev, { type, value: blockMap[type] }]);
    setSaveStatus('unsaved');
  }, []);

  const updateBlock = useCallback((idx: number, value: any) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, value } : b)));
    setSaveStatus('unsaved');
  }, []);

  const removeBlock = useCallback((idx: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
    setSaveStatus('unsaved');
  }, []);

  const moveBlock = useCallback((idx: number, direction: -1 | 1) => {
    setBlocks((prev) => {
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const newBlocks = [...prev];
      [newBlocks[idx], newBlocks[newIdx]] = [newBlocks[newIdx], newBlocks[idx]];
      return newBlocks;
    });
    setSaveStatus('unsaved');
  }, []);

  const handleSave = useCallback(
    async (isAutosave = false) => {
      if (!post.title.trim()) {
        if (!isAutosave) toast('Post title is required.', 'error');
        return;
      }

      try {
        setSaveStatus('saving');
        const payload: any = {
          ...post,
          content: JSON.stringify(blocks),
        };

        let savedSlug = post.slug;

        if (!post.id) {
          const res: any = await postsApi.create(payload);
          const newPost = res.post || res;
          savedSlug = newPost?.slug || post.slug;
        } else {
          await postsApi.update(post.slug || originalSlug, payload);
        }

        lastSavedRef.current = JSON.stringify({ post, blocks });
        setSaveStatus('saved');

        if (!isAutosave) {
          toast('Post saved!', 'success');
        }

        return savedSlug;
      } catch {
        setSaveStatus('unsaved');
        if (!isAutosave) toast('Failed to save post.', 'error');
        return null;
      }
    },
    [post, blocks, originalSlug]
  );

  const handlePublish = useCallback(async () => {
    if (!post.title.trim()) {
      toast('Post title is required.', 'error');
      return;
    }

    try {
      setSaveStatus('saving');
      const payload: any = {
        ...post,
        status: 'published',
        content: JSON.stringify(blocks),
      };

      if (!post.id) {
        await postsApi.create(payload);
      } else {
        await postsApi.update(post.slug || originalSlug, payload);
      }

      setPost((prev) => ({ ...prev, status: 'published' }));
      lastSavedRef.current = JSON.stringify({ post: { ...post, status: 'published' }, blocks });
      setSaveStatus('saved');
      toast('Post published!', 'success');
      router.push(adminRoutes.posts());
    } catch {
      setSaveStatus('unsaved');
      toast('Failed to publish post.', 'error');
    }
  }, [post, blocks, originalSlug, router]);

  // Autosave every 30s
  useEffect(() => {
    if (saveStatus === 'unsaved' && post.id) {
      const timer = setTimeout(() => {
        void handleSave(true);
      }, 30_000);
      autoSaveTimer.current = timer;
      return () => clearTimeout(timer);
    }
  }, [post, blocks, saveStatus, handleSave]);

  const handleBack = () => router.push(adminRoutes.posts());

  const seoScoreBadge = useCallback((score: string) => {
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
  }, []);

  const editorSections = [
    {
      key: 'blocks',
      label: 'Content Blocks',
      content: (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {blockTypes.map((bt) => {
              const Icon = bt.icon;
              return (
                <Button
                  key={bt.type}
                  variant="outline"
                  size="sm"
                  onClick={() => addBlock(bt.type as Block['type'])}
                >
                  <Icon className="mr-1 size-3.5" />
                  {bt.label}
                </Button>
              );
            })}
          </div>

          {blocks.map((block, idx) => (
            <div key={idx} className="bg-muted/30 rounded-lg border p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium capitalize">{block.type}</span>
                  <Badge variant="secondary" className="text-xs">
                    #{idx + 1}
                  </Badge>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={idx === 0}
                    onClick={() => moveBlock(idx, -1)}
                  >
                    <ChevronUp className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={idx === blocks.length - 1}
                    onClick={() => moveBlock(idx, 1)}
                  >
                    <ChevronDown className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => removeBlock(idx)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>

              {block.type === 'text' && (
                <Textarea
                  value={block.value.text || ''}
                  onChange={(e) => updateBlock(idx, { ...block.value, text: e.target.value })}
                  placeholder="Enter text content…"
                  rows={4}
                />
              )}

              {block.type === 'heading' && (
                <div className="flex gap-2">
                  <Input
                    value={block.value.text || ''}
                    onChange={(e) => updateBlock(idx, { ...block.value, text: e.target.value })}
                    placeholder="Heading text…"
                    className="flex-1"
                  />
                  <select
                    value={block.value.level || 2}
                    onChange={(e) =>
                      updateBlock(idx, { ...block.value, level: Number(e.target.value) })
                    }
                    className="border-input rounded-md border px-2 py-2 text-sm"
                  >
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                    <option value={3}>H3</option>
                    <option value={4}>H4</option>
                  </select>
                </div>
              )}

              {block.type === 'image' && (
                <div className="flex flex-col gap-2">
                  <Input
                    value={block.value.url || ''}
                    onChange={(e) => updateBlock(idx, { ...block.value, url: e.target.value })}
                    placeholder="Image URL…"
                  />
                  <Input
                    value={block.value.alt || ''}
                    onChange={(e) => updateBlock(idx, { ...block.value, alt: e.target.value })}
                    placeholder="Alt text…"
                  />
                </div>
              )}

              {block.type === 'quote' && (
                <div className="flex flex-col gap-2">
                  <Textarea
                    value={block.value.text || ''}
                    onChange={(e) => updateBlock(idx, { ...block.value, text: e.target.value })}
                    placeholder="Quote text…"
                    rows={3}
                  />
                  <Input
                    value={block.value.author || ''}
                    onChange={(e) => updateBlock(idx, { ...block.value, author: e.target.value })}
                    placeholder="Author…"
                  />
                </div>
              )}

              {block.type === 'list' && (
                <div className="flex flex-col gap-2">
                  {(block.value.items || ['']).map((item: string, itemIdx: number) => (
                    <div key={itemIdx} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newItems = [...(block.value.items || [])];
                          newItems[itemIdx] = e.target.value;
                          updateBlock(idx, { ...block.value, items: newItems });
                        }}
                        placeholder={`Item ${itemIdx + 1}`}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const newItems = (block.value.items || []).filter(
                            (_: any, i: number) => i !== itemIdx
                          );
                          updateBlock(idx, { ...block.value, items: newItems });
                        }}
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newItems = [...(block.value.items || []), ''];
                      updateBlock(idx, { ...block.value, items: newItems });
                    }}
                  >
                    <Plus className="mr-1 size-3.5" />
                    Add item
                  </Button>
                </div>
              )}

              {block.type === 'faq' && (
                <div className="flex flex-col gap-3">
                  {(block.value.items || []).map((item: any, itemIdx: number) => (
                    <div key={itemIdx} className="flex flex-col gap-2 rounded-lg border p-3">
                      <Input
                        value={item.q || ''}
                        onChange={(e) => {
                          const newItems = [...(block.value.items || [])];
                          newItems[itemIdx] = { ...item, q: e.target.value };
                          updateBlock(idx, { ...block.value, items: newItems });
                        }}
                        placeholder="Question…"
                      />
                      <Textarea
                        value={item.a || ''}
                        onChange={(e) => {
                          const newItems = [...(block.value.items || [])];
                          newItems[itemIdx] = { ...item, a: e.target.value };
                          updateBlock(idx, { ...block.value, items: newItems });
                        }}
                        placeholder="Answer…"
                        rows={2}
                      />
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newItems = [...(block.value.items || []), { q: '', a: '' }];
                      updateBlock(idx, { ...block.value, items: newItems });
                    }}
                  >
                    <Plus className="mr-1 size-3.5" />
                    Add FAQ
                  </Button>
                </div>
              )}
            </div>
          ))}

          {blocks.length === 0 && (
            <div className="text-muted-foreground rounded-lg border-2 border-dashed p-12 text-center">
              <p className="font-medium">No content blocks yet</p>
              <p className="mt-1 text-sm">Add blocks above to start building your post.</p>
            </div>
          )}
        </div>
      ),
    },
  ];

  const tabContent = useMemo(() => {
    const SeoStatusIcon =
      post.seo_score === 'good' ? CheckCircle : post.seo_score === 'ok' ? AlertCircle : XCircle;
    const ReadabilityStatusIcon =
      post.readability_score === 'good'
        ? CheckCircle
        : post.readability_score === 'ok'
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
                    {seoResults.length} automated hints available for this draft.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <SeoStatusIcon className="size-4 text-slate-600" />
                {seoScoreBadge(post.seo_score)}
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
                    {readResults.length} readability checks tracked for this draft.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <ReadabilityStatusIcon className="size-4 text-slate-600" />
                {seoScoreBadge(post.readability_score)}
              </div>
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
            <Label htmlFor="featured-image">Featured image URL</Label>
            <Input
              id="featured-image"
              className="mt-2"
              value={post.image}
              onChange={(event) => updatePost('image', event.target.value)}
              placeholder="https://..."
            />
            <div className="mt-4 overflow-hidden rounded-lg border bg-slate-50">
              {post.image ? (
                <Image
                  src={post.image}
                  alt={post.title || 'Featured image preview'}
                  width={1200}
                  height={720}
                  className="h-48 w-full object-cover"
                />
              ) : (
                <div className="text-muted-foreground flex h-48 items-center justify-center gap-2 text-sm">
                  <ImageIcon className="size-4" />
                  No featured image selected
                </div>
              )}
            </div>
          </div>

          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="og-image">Open Graph image URL</Label>
            <Input
              id="og-image"
              className="mt-2"
              value={post.og_image}
              onChange={(event) => updatePost('og_image', event.target.value)}
              placeholder="https://..."
            />
            <div className="mt-4 overflow-hidden rounded-lg border bg-slate-50">
              {post.og_image ? (
                <Image
                  src={post.og_image}
                  alt={post.title || 'Open Graph image preview'}
                  width={1200}
                  height={630}
                  className="h-48 w-full object-cover"
                />
              ) : (
                <div className="text-muted-foreground flex h-48 items-center justify-center gap-2 text-sm">
                  <ImageIcon className="size-4" />
                  No Open Graph image selected
                </div>
              )}
            </div>
          </div>
        </div>
      ),
      metadata: (
        <>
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
              <Label htmlFor="post-author">Author</Label>
              <Input
                id="post-author"
                className="mt-2"
                value={post.author}
                onChange={(event) => updatePost('author', event.target.value)}
                placeholder="Author name"
              />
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
              <select
                id="post-status"
                className="border-input bg-background mt-2 h-10 w-full rounded-md border px-3 py-2 text-sm"
                value={post.status}
                onChange={(event) => updatePost('status', event.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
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

          <div className="bg-card rounded-lg border p-5 shadow-sm">
            <Label htmlFor="post-location">Location</Label>
            <select
              id="post-location"
              className="border-input bg-background mt-2 h-10 w-full rounded-md border px-3 py-2 text-sm"
              value={post.location}
              onChange={(event) => updatePost('location', event.target.value)}
            >
              <option value="">No linked location</option>
              {locationsList.map((location: any) => (
                <option key={location.id ?? location.slug ?? location.name} value={location.name}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
        </>
      ),
      preview: (
        <div className="bg-card rounded-lg border p-6 shadow-sm">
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
            {post.slug ? (
              <Button variant="outline" asChild>
                <Link
                  href={post.status === 'published' ? `/blog/${post.slug}` : adminRoutes.posts()}
                  target={post.status === 'published' ? '_blank' : undefined}
                >
                  Open preview
                </Link>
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
                      {(block.value.items || []).map((item: any, itemIndex: number) => (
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
      ),
    } satisfies Partial<Record<PostEditorTabKey, ReactNode>>;
  }, [
    blocks,
    isSlugLocked,
    locationsList,
    post,
    readResults.length,
    seoScoreBadge,
    seoResults.length,
    updatePost,
    updateSlug,
  ]);

  return (
    <PostEditorLayout
      title={post.title}
      subtitle={post.id ? `Editing post ${post.slug}` : 'Creating a new post'}
      sections={editorSections}
      saveStatus={saveStatus}
      postStatus={post.status}
      onBack={handleBack}
      onSave={() => void handleSave()}
      onPublish={handlePublish}
      onPreview={
        post.slug && post.status === 'published'
          ? () => window.open(`/blog/${post.slug}`, '_blank')
          : undefined
      }
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabContent={tabContent}
    />
  );
}
