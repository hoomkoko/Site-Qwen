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
import { Textarea } from '@/components/ui/textarea';
import {
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminPageHeader,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { categoriesApi, type ApiCategory } from '@/lib/api-client';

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

  const categoriesQuery = useQuery({
    queryKey: adminQueryKeys.categories.list(),
    queryFn: () => categoriesApi.list(),
  });

  const refreshCategories = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.categories.all });
  }, [queryClient]);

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

  const columns = useMemo<ColumnDef<ApiCategory>[]>(
    () => [
      {
        header: 'Category',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div className="flex min-w-[15rem] items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-1 size-3 rounded-full border border-slate-200"
              style={{ backgroundColor: row.original.color || DEFAULT_CATEGORY_COLOR }}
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
                  toast(
                    `${tourCount} tour${tourCount === 1 ? '' : 's'} still use this category. Reassign them before deleting.`,
                    'warning'
                  );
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
            <Input
              id="category-color"
              value={draft.color}
              onChange={(event) =>
                setDraft((current) => ({ ...current, color: event.target.value }))
              }
            />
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
      {confirmDialog}
    </>
  );
}
