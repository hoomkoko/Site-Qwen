'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Edit3, Plus, Trash2 } from 'lucide-react';

import { toast } from '@/components/Toast';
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
import { Textarea } from '@/components/ui/textarea';
import {
  AdminColorSwatch,
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminPageHeader,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, categoriesApi, toursApi, type ApiCategory } from '@/lib/api-client';

const DEFAULT_CATEGORY_COLOR = '#64748b';

type CategoryDraft = {
  id?: string;
  name: string;
  color: string;
  description: string;
};

const emptyDraft = (): CategoryDraft => ({
  name: '',
  color: DEFAULT_CATEGORY_COLOR,
  description: '',
});

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CategoryDraft>(emptyDraft());
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiCategory | null>(null);
  const [replacementCategoryId, setReplacementCategoryId] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: adminQueryKeys.categories.list(),
    queryFn: () => categoriesApi.list(),
  });

  const reassignPreviewQuery = useQuery({
    queryKey: adminQueryKeys.tours.list({
      categoryId: deleteTarget?.id ?? 'none',
      limit: 8,
      page: 1,
    }),
    enabled: Boolean(deleteTarget?.id && (deleteTarget._count?.tours ?? 0) > 0),
    queryFn: () =>
      adminApi.tours({
        categoryId: deleteTarget!.id,
        limit: '8',
        page: '1',
      }),
  });

  const refreshCategories = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.categories.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all }),
    ]);
  }, [queryClient]);

  const closeDeleteFlow = useCallback(() => {
    setDeleteTarget(null);
    setReplacementCategoryId('');
  }, []);

  const handleSave = useCallback(async () => {
    if (!draft.name.trim()) {
      toast('Category name is required.', 'warning');
      return;
    }

    setIsSaving(true);

    try {
      if (draft.id) {
        await categoriesApi.update(draft.id, {
          name: draft.name.trim(),
          color: draft.color.trim() || DEFAULT_CATEGORY_COLOR,
          description: draft.description.trim() || undefined,
        });
        toast('Category updated.', 'success');
      } else {
        await categoriesApi.create({
          name: draft.name.trim(),
          color: draft.color.trim() || DEFAULT_CATEGORY_COLOR,
          description: draft.description.trim() || undefined,
        });
        toast('Category created.', 'success');
      }

      setOpen(false);
      setDraft(emptyDraft());
      await refreshCategories();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to save category.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, refreshCategories]);

  const handleReassignAndDelete = useCallback(async () => {
    if (!deleteTarget) {
      return;
    }

    if (!replacementCategoryId) {
      toast('Choose a replacement category before deleting this one.', 'warning');
      return;
    }

    setIsDeleting(true);

    try {
      const reassignmentIds: string[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const response = await adminApi.tours({
          categoryId: deleteTarget.id,
          limit: '200',
          page: String(page),
        });

        reassignmentIds.push(...response.tours.map((tour) => tour.id));
        totalPages = response.pagination?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages);

      await Promise.all(
        reassignmentIds.map((tourId) =>
          toursApi.update(tourId, { categoryId: replacementCategoryId })
        )
      );

      await categoriesApi.delete(deleteTarget.id);
      toast(
        `${reassignmentIds.length} tour${reassignmentIds.length === 1 ? '' : 's'} reassigned and category deleted.`,
        'success'
      );
      closeDeleteFlow();
      await refreshCategories();
    } catch (error) {
      toast(
        error instanceof Error ? error.message : 'Failed to reassign tours and delete category.',
        'error'
      );
    } finally {
      setIsDeleting(false);
    }
  }, [closeDeleteFlow, deleteTarget, refreshCategories, replacementCategoryId]);

  const columns = useMemo<ColumnDef<ApiCategory>[]>(
    () => [
      {
        header: 'Category',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div className="flex min-w-[15rem] items-start gap-3">
            <AdminColorSwatch
              className="mt-1"
              color={row.original.color || DEFAULT_CATEGORY_COLOR}
            />
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-slate-900">{row.original.name}</span>
              {row.original.description ? (
                <span className="text-sm text-slate-500">{row.original.description}</span>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        header: 'Slug',
        accessorKey: 'slug',
        cell: ({ row }) => <span className="text-slate-500">{row.original.slug}</span>,
      },
      {
        header: 'Tours',
        id: 'tours',
        cell: ({ row }) => <Badge variant="outline">{row.original._count?.tours ?? 0}</Badge>,
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setDraft({
                  id: row.original.id,
                  name: row.original.name,
                  color: row.original.color || DEFAULT_CATEGORY_COLOR,
                  description: row.original.description || '',
                });
                setOpen(true);
              }}
            >
              <Edit3 data-icon="inline-start" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const tourCount = row.original._count?.tours ?? 0;
                if (tourCount > 0) {
                  setDeleteTarget(row.original);
                  setReplacementCategoryId('');
                  return;
                }

                askConfirm(
                  'Delete category',
                  `Delete "${row.original.name}"? This action cannot be undone.`,
                  async () => {
                    try {
                      await categoriesApi.delete(row.original.id);
                      toast('Category deleted.', 'success');
                      await refreshCategories();
                    } catch (error) {
                      toast(
                        error instanceof Error ? error.message : 'Failed to delete category.',
                        'error'
                      );
                    }
                  }
                );
              }}
            >
              <Trash2 data-icon="inline-start" />
              Delete
            </Button>
          </div>
        ),
      },
    ],
    [askConfirm, refreshCategories]
  );

  if (categoriesQuery.isPending) {
    return <AdminLoadingState label="Loading categories..." />;
  }

  if (categoriesQuery.error) {
    return (
      <AdminErrorState
        title="Categories unavailable"
        message="The taxonomy manager could not be loaded."
        onRetry={() => {
          void refreshCategories();
        }}
      />
    );
  }

  const categories = categoriesQuery.data ?? [];
  const replacementCategories = categories.filter((category) => category.id !== deleteTarget?.id);

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Tour Categories"
          description="Manage the category taxonomy, keep colors consistent, and prevent unsafe deletes when tours are still attached."
          meta={
            <>
              <Badge variant="secondary">{categories.length} categories</Badge>
              <Badge variant="outline">
                {categories.filter((category) => (category._count?.tours ?? 0) > 0).length} in use
              </Badge>
            </>
          }
          actions={
            <Button
              onClick={() => {
                setDraft(emptyDraft());
                setOpen(true);
              }}
            >
              <Plus data-icon="inline-start" />
              New category
            </Button>
          }
        />

        <AdminDataTable
          columns={columns}
          data={categories}
          emptyMessage="No categories exist yet. Create the first taxonomy entry."
        />
      </section>

      <AdminEntityDrawer
        open={open}
        onOpenChange={setOpen}
        title={draft.id ? 'Edit category' : 'Create category'}
        description="Keep category naming and color coding consistent across tours and discovery surfaces."
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => void handleSave()} disabled={isSaving}>
              {draft.id ? 'Save changes' : 'Create category'}
            </Button>
          </div>
        }
      >
        <AdminFormSection
          title="Category details"
          description="These fields drive admin labeling and public tour organization."
        >
          <div className="space-y-2">
            <Label htmlFor="category-name">Name</Label>
            <Input
              id="category-name"
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-color">Color</Label>
            <div className="flex items-center gap-3">
              <AdminColorSwatch color={draft.color || DEFAULT_CATEGORY_COLOR} size="md" />
              <Input
                id="category-color"
                value={draft.color}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, color: event.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-description">Description</Label>
            <Textarea
              id="category-description"
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({ ...current, description: event.target.value }))
              }
            />
          </div>
        </AdminFormSection>
      </AdminEntityDrawer>

      <AdminEntityDrawer
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            closeDeleteFlow();
          }
        }}
        title={deleteTarget ? `Reassign tours from ${deleteTarget.name}` : 'Reassign tours'}
        description="Move attached tours into another category before deleting this taxonomy entry."
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button variant="outline" onClick={closeDeleteFlow}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleReassignAndDelete()}
              disabled={
                isDeleting ||
                replacementCategories.length === 0 ||
                !replacementCategoryId ||
                reassignPreviewQuery.isPending
              }
            >
              {isDeleting ? 'Reassigning...' : 'Reassign tours and delete'}
            </Button>
          </div>
        }
      >
        {deleteTarget ? (
          <div className="flex flex-col gap-6">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">
                {deleteTarget._count?.tours ?? 0} tour
                {(deleteTarget._count?.tours ?? 0) === 1 ? '' : 's'} still use this category.
              </p>
              <p className="mt-2">
                Pick a replacement category and the admin will move every attached tour before the
                delete runs.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="replacement-category">Replacement category</Label>
              <Select value={replacementCategoryId} onValueChange={setReplacementCategoryId}>
                <SelectTrigger id="replacement-category">
                  <SelectValue placeholder="Select a replacement category" />
                </SelectTrigger>
                <SelectContent>
                  {replacementCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {replacementCategories.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Create another category before deleting this one.
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Affected tours preview</h3>
              {reassignPreviewQuery.isPending ? (
                <p className="mt-3 text-sm text-slate-500">Loading tours in this category...</p>
              ) : reassignPreviewQuery.data?.tours?.length ? (
                <div className="mt-3 space-y-2">
                  {reassignPreviewQuery.data.tours.map((tour) => (
                    <div
                      key={tour.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{tour.title}</p>
                        <p className="text-xs text-slate-500">{tour.slug || tour.id}</p>
                      </div>
                      <Badge variant="outline">{tour.status || 'draft'}</Badge>
                    </div>
                  ))}
                  {(deleteTarget._count?.tours ?? 0) > reassignPreviewQuery.data.tours.length ? (
                    <p className="text-xs text-slate-500">
                      Showing the first {reassignPreviewQuery.data.tours.length} tours in this
                      category. The reassignment will still process every matching tour.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No tours are currently attached to this category.
                </p>
              )}
            </div>
          </div>
        ) : null}
      </AdminEntityDrawer>
      {confirmDialog}
    </>
  );
}
