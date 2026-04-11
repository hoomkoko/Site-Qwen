'use client';

import { useEffect, useState, useCallback, Suspense, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { postsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { Plus, Trash2, ChevronUp, ChevronDown, X } from 'lucide-react';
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
import {
  analyzePostDraft,
  buildPostPayload,
  normalizePostForEditor,
} from '@/features/admin/posts/components/editor/post-editor-diagnostics';
import {
  buildPostTabContent,
  PostEditorFooter,
  PostEditorInspectorPanel,
} from '@/features/admin/posts/components/editor/PostEditorPanels';
import {
  AdminLoadingState,
  AdminMediaCollectionField,
  AdminMediaField,
  AdminUnsavedChangesDialog,
} from '@/features/admin/shared/components';
import { useAdminUnsavedChangesGuard } from '@/features/admin/shared/hooks/use-admin-unsaved-changes-guard';
import { evaluatePostCompleteness } from '@/features/admin/shared/lib/entity-completeness';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { hasAdminCapability } from '@/features/admin/shared/utils/permissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { z } from 'zod';
import {
  postBasicsSchema,
  postMediaSchema,
  postSeoSchema,
} from '@/features/admin/posts/components/editor/post-schemas';

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PostEditorPage({ initialSlug }: { initialSlug?: string | null } = {}) {
  return (
    <Suspense
      fallback={<AdminLoadingState label="Loading post editor..." className="min-h-screen" />}
    >
      <AddPostPageContent initialSlug={initialSlug} />
    </Suspense>
  );
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const postEditorFormSchema = z.object({
  id: z.string().nullable().optional(),
  content: z.string().default('[]'),
  ...postBasicsSchema.shape,
  ...postMediaSchema.shape,
  ...postSeoSchema.shape,
});

type PostEditorFormValues = PostData;

function AddPostPageContent({ initialSlug }: { initialSlug?: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin, loading } = useAuth();
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [savedBlocksSnapshot, setSavedBlocksSnapshot] = useState(() => JSON.stringify([]));
  const [activeTab, setActiveTab] = useState<PostEditorTabKey>('editor');
  const [originalSlug, setOriginalSlug] = useState('');
  const [isSlugLocked, setIsSlugLocked] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const form = useForm<PostEditorFormValues>({
    resolver: zodResolver(postEditorFormSchema) as any,
    defaultValues: defaultPost(),
    mode: 'onBlur',
  });
  const post = (useWatch({ control: form.control }) as PostEditorFormValues) ?? defaultPost();
  const blocksAreDirty = useMemo(
    () => JSON.stringify(blocks) !== savedBlocksSnapshot,
    [blocks, savedBlocksSnapshot]
  );
  const isDirty = form.formState.isDirty || blocksAreDirty;
  const saveStatus = isSaving ? 'saving' : isDirty ? 'unsaved' : 'saved';

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) return;

    const editSlug = initialSlug || params.get('slug') || params.get('id');
    if (editSlug) {
      postsApi
        .get(editSlug)
        .then((res: any) => {
          const found = res.post || res;
          if (found) {
            const normalized = normalizePostForEditor(found, user.name || 'Admin');
            setOriginalSlug(found.slug || editSlug);
            setIsSlugLocked(false);
            form.reset(normalized.post);
            setBlocks(normalized.blocks);
            setSavedBlocksSnapshot(JSON.stringify(normalized.blocks));
          }
        })
        .catch((error) => {
          toast(getErrorMessage(error, 'Post not found'), 'error');
        });
    } else {
      const nextPost = defaultPost({ name: user?.name || 'Admin' });
      form.reset(nextPost);
      setBlocks([]);
      setSavedBlocksSnapshot(JSON.stringify([]));
    }
  }, [form, user, isAdmin, initialSlug, loading, params]);

  const updatePost = useCallback(
    (key: keyof PostData, value: any) => {
      form.setValue(key as never, value as never, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });

      if (key === 'title' && isSlugLocked) {
        form.setValue('slug', slugifyPostTitle(String(value)), {
          shouldDirty: true,
          shouldTouch: true,
          shouldValidate: true,
        });
      }
    },
    [form, isSlugLocked]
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
  }, []);

  const updateBlock = useCallback((idx: number, value: any) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, value } : b)));
  }, []);

  const removeBlock = useCallback((idx: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const moveBlock = useCallback((idx: number, direction: -1 | 1) => {
    setBlocks((prev) => {
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const newBlocks = [...prev];
      [newBlocks[idx], newBlocks[newIdx]] = [newBlocks[newIdx], newBlocks[idx]];
      return newBlocks;
    });
  }, []);

  const diagnostics = useMemo(() => analyzePostDraft(post, blocks), [blocks, post]);
  const postCompleteness = useMemo(
    () => evaluatePostCompleteness({ post, blocks, diagnostics }),
    [blocks, diagnostics, post]
  );
  const hasPublishErrors = diagnostics.publishErrors.length > 0;
  const canReadAudit = hasAdminCapability(user?.role, 'audit:read');

  const handleSave = useCallback(
    async (isAutosave = false) => {
      const isValid = await form.trigger();
      if (!isValid) {
        if (!isAutosave) toast('Review the post validation summary before saving.', 'error');
        return;
      }

      try {
        setIsSaving(true);
        const currentPost = form.getValues();
        const payload = buildPostPayload(currentPost, blocks, diagnostics);

        let savedSlug = payload.slug;

        if (!currentPost.id) {
          const res: any = await postsApi.create(payload);
          const newPost = res.post || res;
          savedSlug = newPost?.slug || payload.slug;
          const normalized = normalizePostForEditor(newPost, user?.name || currentPost.author);
          form.reset(normalized.post);
          setBlocks(normalized.blocks);
          setSavedBlocksSnapshot(JSON.stringify(normalized.blocks));
          setOriginalSlug(savedSlug);
          router.replace(adminRoutes.post(savedSlug));
        } else {
          await postsApi.update(currentPost.slug || originalSlug, payload);
          form.reset({
            ...currentPost,
            slug: savedSlug,
            seo_score: diagnostics.seoScore,
            readability_score: diagnostics.readabilityScore,
          });
          setSavedBlocksSnapshot(JSON.stringify(blocks));
          setOriginalSlug(savedSlug);
        }

        if (!isAutosave) {
          toast('Post saved!', 'success');
        }

        return savedSlug;
      } catch (error) {
        if (!isAutosave) toast(getErrorMessage(error, 'Failed to save post.'), 'error');
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [blocks, diagnostics, form, user, router, originalSlug]
  );

  const unsavedChangesGuard = useAdminUnsavedChangesGuard({
    isDirty,
    onSave: async () => Boolean(await handleSave()),
  });

  const handlePublish = useCallback(async () => {
    const isValid = await form.trigger();
    if (!isValid) {
      toast('Review the post validation summary before publishing.', 'error');
      return;
    }

    if (hasPublishErrors) {
      setActiveTab('preview');
      toast(diagnostics.publishErrors[0], 'error');
      return;
    }

    try {
      setIsSaving(true);
      const currentPost = form.getValues();
      const payload = {
        ...buildPostPayload(currentPost, blocks, diagnostics),
        status: 'published',
      };

      if (!currentPost.id) {
        const res: any = await postsApi.create(payload);
        const newPost = res.post || res;
        const normalized = normalizePostForEditor(newPost, user?.name || currentPost.author);
        form.reset(normalized.post);
        setBlocks(normalized.blocks);
        setSavedBlocksSnapshot(JSON.stringify(normalized.blocks));
        setOriginalSlug(newPost?.slug || payload.slug);
      } else {
        await postsApi.update(currentPost.slug || originalSlug, payload);
        form.reset({
          ...currentPost,
          slug: payload.slug,
          status: 'published',
          seo_score: diagnostics.seoScore,
          readability_score: diagnostics.readabilityScore,
        });
        setSavedBlocksSnapshot(JSON.stringify(blocks));
      }

      toast('Post published!', 'success');
      router.push(adminRoutes.posts());
    } catch (error) {
      toast(getErrorMessage(error, 'Failed to publish post.'), 'error');
    } finally {
      setIsSaving(false);
    }
  }, [blocks, diagnostics, form, hasPublishErrors, user, originalSlug, router]);

  // Autosave every 30s
  useEffect(() => {
    if (isDirty && post.id) {
      const timer = setTimeout(() => {
        void handleSave(true);
      }, 30_000);
      autoSaveTimer.current = timer;
      return () => clearTimeout(timer);
    }
  }, [isDirty, post.id, handleSave]);

  const handleBack = () => {
    unsavedChangesGuard.requestTransition(() => router.push(adminRoutes.posts()));
  };

  const handlePreview = useCallback(async () => {
    if (saveStatus === 'saving') {
      return;
    }

    if (!post.title.trim()) {
      toast('Post title is required before previewing.', 'error');
      setActiveTab('preview');
      return;
    }

    const previewWindow = window.open('', '_blank', 'noopener,noreferrer');
    let previewSlug = post.slug.trim() || originalSlug;

    if (saveStatus === 'unsaved' || !post.id || !previewSlug) {
      const savedSlug = await handleSave();
      if (!savedSlug) {
        previewWindow?.close();
        setActiveTab('preview');
        return;
      }

      previewSlug = savedSlug;
    }

    if (!previewSlug) {
      previewWindow?.close();
      setActiveTab('preview');
      toast('Save the post once before opening browser preview.', 'error');
      return;
    }

    const previewHref = `/blog/${previewSlug}?preview=1`;

    if (previewWindow) {
      previewWindow.location.href = previewHref;
      return;
    }

    window.open(previewHref, '_blank', 'noopener,noreferrer');
  }, [handleSave, originalSlug, post.id, post.slug, post.title, saveStatus]);

  const editorSections = [
    {
      key: 'blocks',
      label: 'Content Blocks',
      badge: hasPublishErrors ? (
        <Badge className="border-red-300 bg-red-50 text-red-700" variant="outline">
          {diagnostics.publishErrors.length} blockers
        </Badge>
      ) : diagnostics.publishWarnings.length ? (
        <Badge className="border-amber-300 bg-amber-50 text-amber-700" variant="outline">
          {diagnostics.publishWarnings.length} warnings
        </Badge>
      ) : (
        <Badge className="border-green-300 bg-green-50 text-green-700" variant="outline">
          Ready
        </Badge>
      ),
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
                  <Select
                    value={String(block.value.level || 2)}
                    onValueChange={(value) =>
                      updateBlock(idx, { ...block.value, level: Number(value) })
                    }
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue placeholder="H2" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">H1</SelectItem>
                      <SelectItem value="2">H2</SelectItem>
                      <SelectItem value="3">H3</SelectItem>
                      <SelectItem value="4">H4</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {block.type === 'image' && (
                <div className="flex flex-col gap-2">
                  <AdminMediaField
                    label="Image"
                    value={block.value.url || ''}
                    onChange={(url) => updateBlock(idx, { ...block.value, url })}
                    onSelectImage={(image) =>
                      updateBlock(idx, {
                        ...block.value,
                        url: image.url,
                        alt: block.value.alt?.trim() ? block.value.alt : (image.alt ?? ''),
                      })
                    }
                    helperText="Choose a library asset for this inline image block or paste a URL as a fallback."
                    pickerTitle="Choose block image"
                    pickerDescription="Select the image used in this content block."
                  />
                  <Input
                    value={block.value.alt || ''}
                    onChange={(e) => updateBlock(idx, { ...block.value, alt: e.target.value })}
                    placeholder="Alt text…"
                  />
                </div>
              )}

              {(block.type === 'gallery' || block.type === 'slider') && (
                <AdminMediaCollectionField
                  label={block.type === 'gallery' ? 'Gallery images' : 'Slider images'}
                  value={block.value.images || []}
                  onChange={(images) => updateBlock(idx, { ...block.value, images })}
                  helperText="Choose multiple images from the library and keep their display order aligned with the article."
                  pickerTitle={
                    block.type === 'gallery' ? 'Choose gallery images' : 'Choose slider images'
                  }
                  pickerDescription="Select the images that belong to this post block."
                  showUrlFallback={false}
                />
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

  const tabContent = useMemo(
    () =>
      buildPostTabContent({
        blocks,
        diagnostics,
        formErrors: form.formState.errors,
        handlePreview: () => {
          void handlePreview();
        },
        isSlugLocked,
        post,
        setIsSlugLocked,
        updatePost,
        updateSlug,
        userName: user?.name,
      }),
    [
      blocks,
      diagnostics,
      form.formState.errors,
      handlePreview,
      isSlugLocked,
      post,
      updatePost,
      updateSlug,
      user?.name,
    ]
  );
  return (
    <>
      <PostEditorLayout
        title={post.title}
        subtitle={post.id ? `Editing post ${post.slug}` : 'Creating a new post'}
        sections={editorSections}
        headerMeta={
          <>
            <Badge variant="secondary">{postCompleteness.score}% launch ready</Badge>
            <Badge variant="outline">{diagnostics.wordCount} words</Badge>
            <Badge variant="outline">{diagnostics.estimatedReadingMinutes} min read</Badge>
            {diagnostics.publishErrors.length ? (
              <Badge className="border-red-300 bg-red-50 text-red-700" variant="outline">
                {diagnostics.publishErrors.length} blockers
              </Badge>
            ) : null}
            {diagnostics.publishWarnings.length ? (
              <Badge className="border-amber-300 bg-amber-50 text-amber-700" variant="outline">
                {diagnostics.publishWarnings.length} warnings
              </Badge>
            ) : null}
          </>
        }
        saveStatus={saveStatus}
        postStatus={post.status}
        onBack={handleBack}
        onSave={() => void handleSave()}
        onPublish={handlePublish}
        publishDisabled={saveStatus === 'saving' || hasPublishErrors}
        onPreview={() => void handlePreview()}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabContent={tabContent}
        inspector={
          <PostEditorInspectorPanel
            canReadAudit={canReadAudit}
            diagnostics={diagnostics}
            post={post}
            postCompleteness={postCompleteness}
            blocksCount={blocks.length}
          />
        }
        footer={
          <PostEditorFooter
            canPublish={saveStatus !== 'saving' && !hasPublishErrors}
            handlePreview={() => void handlePreview()}
            handlePublish={handlePublish}
            handleSave={() => {
              void handleSave();
            }}
            isSaving={saveStatus === 'saving'}
            isPublished={post.status === 'published'}
          />
        }
      />

      <AdminUnsavedChangesDialog
        open={unsavedChangesGuard.dialogOpen}
        onOpenChange={unsavedChangesGuard.setDialogOpen}
        onSave={() => {
          void unsavedChangesGuard.saveAndContinue();
        }}
        onDiscard={unsavedChangesGuard.discardAndContinue}
        isSaving={saveStatus === 'saving' || unsavedChangesGuard.isContinuing}
        title="Leave with unsaved post changes?"
        description="Save the current post draft before leaving, or discard these edits and continue back to the posts list."
        saveLabel="Save and leave"
        discardLabel="Leave without saving"
      />
    </>
  );
}
