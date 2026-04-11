'use client';

import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { BarChart3, CalendarClock, Flag, PlusCircle, Rocket, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { toast } from '@/components/Toast';

import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPageScaffold,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminFeatureFlagsQuery } from '@/features/admin/feature-flags/queries';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, type AdminFeatureFlagRecord } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

const featureFlagFormSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(120),
    key: z
      .string()
      .min(2, 'Key must be at least 2 characters')
      .max(80)
      .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and dashes only'),
    description: z.string().max(500).optional(),
    variantsText: z.string().min(1, 'At least one variant is required'),
    allocationText: z.string().min(1, 'Allocation is required'),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    targetAudienceText: z.string().optional(),
    isActive: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const variants = parseVariants(value.variantsText);
    const allocation = parseAllocation(value.allocationText);

    if (variants.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['variantsText'],
        message: 'At least one variant is required.',
      });
    }

    if (!allocation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocationText'],
        message: 'Use one allocation entry per line like control: 50.',
      });
      return;
    }

    const keys = Object.keys(allocation);
    if (keys.length !== variants.length || !variants.every((variant) => keys.includes(variant))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocationText'],
        message: 'Allocation entries must match the variant names.',
      });
    }

    const total = Object.values(allocation).reduce((sum, current) => sum + current, 0);
    if (total !== 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocationText'],
        message: 'Allocation must total exactly 100%.',
      });
    }

    if (value.targetAudienceText?.trim()) {
      try {
        JSON.parse(value.targetAudienceText);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['targetAudienceText'],
          message: 'Target audience must be valid JSON.',
        });
      }
    }

    if (value.startDate && value.endDate && new Date(value.startDate) > new Date(value.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be after the start date.',
      });
    }
  });

type FeatureFlagFormValues = z.infer<typeof featureFlagFormSchema>;

const defaultValues: FeatureFlagFormValues = {
  name: '',
  key: '',
  description: '',
  variantsText: 'control\ntreatment',
  allocationText: 'control: 50\ntreatment: 50',
  startDate: '',
  endDate: '',
  targetAudienceText: '',
  isActive: false,
};

function slugifyKey(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function parseVariants(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseAllocation(value: string) {
  try {
    return Object.fromEntries(
      value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [rawKey, rawValue] = line.split(':');

          if (!rawKey || !rawValue) {
            throw new Error('Invalid allocation row');
          }

          return [rawKey.trim(), Number.parseInt(rawValue.trim(), 10)];
        })
    );
  } catch {
    return null;
  }
}

function toDateTimeLocalValue(value?: string | null) {
  return value ? new Date(value).toISOString().slice(0, 16) : '';
}

function fromDateTimeLocalValue(value?: string) {
  return value ? new Date(value).toISOString() : null;
}

function buildFormValues(flag?: AdminFeatureFlagRecord | null): FeatureFlagFormValues {
  if (!flag) {
    return defaultValues;
  }

  return {
    name: flag.name,
    key: flag.key,
    description: flag.description ?? '',
    variantsText: flag.variants.join('\n'),
    allocationText: Object.entries(flag.allocation)
      .map(([variant, allocation]) => `${variant}: ${allocation}`)
      .join('\n'),
    startDate: toDateTimeLocalValue(flag.startDate),
    endDate: toDateTimeLocalValue(flag.endDate),
    targetAudienceText: flag.targetAudience ? JSON.stringify(flag.targetAudience, null, 2) : '',
    isActive: flag.isActive,
  };
}

function buildPayload(values: FeatureFlagFormValues) {
  const allocation = parseAllocation(values.allocationText);

  let targetAudience: Record<string, unknown> | null = null;
  if (values.targetAudienceText?.trim()) {
    try {
      targetAudience = JSON.parse(values.targetAudienceText) as Record<string, unknown>;
    } catch {
      // malformed JSON — omit the audience filter rather than crashing
    }
  }

  return {
    key: values.key,
    name: values.name,
    description: values.description?.trim() || null,
    variants: parseVariants(values.variantsText),
    allocation: allocation ?? {},
    isActive: values.isActive,
    startDate: fromDateTimeLocalValue(values.startDate),
    endDate: fromDateTimeLocalValue(values.endDate),
    targetAudience,
  };
}

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString() : 'Not scheduled';
}

function statusTone(flag: AdminFeatureFlagRecord) {
  if (flag.isActive) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }

  if (flag.startDate && new Date(flag.startDate).getTime() > Date.now()) {
    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  if (flag.endDate && new Date(flag.endDate).getTime() < Date.now()) {
    return 'border-slate-300 bg-slate-100 text-slate-600';
  }

  return 'border-slate-200 bg-slate-50 text-slate-700';
}

export default function FeatureFlagsPage() {
  const queryClient = useQueryClient();
  const flagsQuery = useAdminFeatureFlagsQuery();
  const [selectedFlag, setSelectedFlag] = useState<AdminFeatureFlagRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const form = useForm<FeatureFlagFormValues>({
    resolver: zodResolver(featureFlagFormSchema),
    defaultValues,
  });

  useEffect(() => {
    form.reset(buildFormValues(selectedFlag));
  }, [form, selectedFlag]);

  const counts = flagsQuery.data?.counts;
  const flags = flagsQuery.data?.flags ?? [];
  const activeCount = counts?.active ?? 0;
  const targetedCount = flags.filter(
    (flag) => Boolean(flag.targetAudience) && Object.keys(flag.targetAudience ?? {}).length > 0
  ).length;
  const flagsWithTraffic = flags.filter((flag) =>
    (flag.stats ?? []).some((stat) => stat.total > 0)
  ).length;
  const sortedFlags = useMemo(
    () =>
      [...flags].sort((left, right) => {
        if (left.isActive !== right.isActive) {
          return Number(right.isActive) - Number(left.isActive);
        }

        return left.name.localeCompare(right.name);
      }),
    [flags]
  );

  const featuredStats = useMemo(
    () => [
      {
        label: 'Flags tracked',
        value: counts?.total ?? 0,
        icon: Flag,
        hint: 'Experiment and rollout switches currently managed in admin',
      },
      {
        label: 'Active rollouts',
        value: activeCount,
        icon: Rocket,
        hint: 'Flags currently serving non-control behavior',
      },
      {
        label: 'Scheduled launches',
        value: counts?.scheduled ?? 0,
        icon: CalendarClock,
        hint: 'Flags with a future activation window',
      },
      {
        label: 'Expired windows',
        value: counts?.expired ?? 0,
        icon: BarChart3,
        hint: 'Flags whose experiment window has already ended',
      },
    ],
    [activeCount, counts?.expired, counts?.scheduled, counts?.total]
  );

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.featureFlags.all });
  };

  const handleCreateNew = () => {
    setSelectedFlag(null);
    form.reset(defaultValues);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    setIsSaving(true);

    try {
      const payload = buildPayload(values);

      if (selectedFlag) {
        await adminApi.updateFeatureFlag(selectedFlag.id, payload);
        toast('Feature flag updated.', 'success');
      } else {
        await adminApi.createFeatureFlag(payload);
        toast('Feature flag created.', 'success');
      }

      await handleRefresh();
      handleCreateNew();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to save feature flag.', 'error');
    } finally {
      setIsSaving(false);
    }
  });

  const handleToggle = async (flag: AdminFeatureFlagRecord, nextValue: boolean) => {
    try {
      await adminApi.updateFeatureFlag(flag.id, { isActive: nextValue });
      toast(nextValue ? 'Feature flag activated.' : 'Feature flag paused.', 'success');
      await handleRefresh();
      if (selectedFlag?.id === flag.id) {
        setSelectedFlag({ ...flag, isActive: nextValue });
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to update feature flag.', 'error');
    }
  };

  const handleDelete = async (flag: AdminFeatureFlagRecord) => {
    setIsDeleting(flag.id);

    try {
      await adminApi.deleteFeatureFlag(flag.id);
      toast('Feature flag deleted.', 'success');
      await handleRefresh();
      if (selectedFlag?.id === flag.id) {
        handleCreateNew();
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to delete feature flag.', 'error');
    } finally {
      setIsDeleting(null);
    }
  };

  if (flagsQuery.isPending) {
    return <AdminLoadingState label="Loading feature flags..." />;
  }

  if (flagsQuery.error || !flagsQuery.data) {
    return (
      <AdminErrorState
        title="Feature flags unavailable"
        message="The rollout registry could not be loaded right now."
        onRetry={() => {
          void flagsQuery.refetch();
        }}
      />
    );
  }

  return (
    <AdminPageScaffold
      eyebrow="Experiments"
      title="Feature Flags"
      description="Manage controlled rollouts, experiment allocations, and audience targeting from one admin registry."
      actions={
        <Button type="button" onClick={handleCreateNew}>
          <PlusCircle data-icon="inline-start" />
          New flag
        </Button>
      }
      meta={
        <>
          <Badge variant="secondary">{flags.length} configured flags</Badge>
          <Badge variant="outline">{activeCount} currently active</Badge>
        </>
      }
    >
      <AdminStatsStrip items={featuredStats} className="xl:grid-cols-2 2xl:grid-cols-4" />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="admin-panel-card grid gap-4 p-4 md:grid-cols-3">
          {[
            ['Active now', String(activeCount)],
            ['Audience targeted', String(targetedCount)],
            ['Receiving traffic', String(flagsWithTraffic)],
          ].map(([label, value]) => (
            <div key={label} className="space-y-1">
              <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                {label}
              </p>
              <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
            </div>
          ))}
        </div>
        <div className="admin-panel-card flex flex-col gap-2 p-4">
          <p className="text-sm font-semibold text-slate-900">Rollout desk</p>
          <p className="text-sm text-slate-500">
            Keep configuration on the left and active experiments on the right so release control,
            timing, and experiment traffic stay in one scan.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <section className="admin-panel-card p-5 xl:sticky xl:top-[5.5rem] xl:self-start">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">
              {selectedFlag ? 'Edit feature flag' : 'Create feature flag'}
            </h2>
            <p className="text-sm text-slate-500">
              Define rollout keys, experiment weights, timing windows, and optional audience JSON.
            </p>
          </div>

          <div className="mt-5">
            <Form {...form}>
              <form className="space-y-5" onSubmit={handleSubmit}>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Homepage hero experiment"
                          onBlur={(event) => {
                            field.onBlur();
                            if (!form.getValues('key')) {
                              form.setValue('key', slugifyKey(event.target.value), {
                                shouldDirty: true,
                              });
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="key"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Key</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="homepage-hero-experiment" />
                      </FormControl>
                      <FormDescription>
                        Stable identifier used in code and analytics.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="What this rollout changes and why it exists."
                          rows={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="variantsText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Variants</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder={'control\ntreatment'} rows={4} />
                      </FormControl>
                      <FormDescription>One variant per line.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="allocationText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Allocation</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder={'control: 50\ntreatment: 50'} rows={4} />
                      </FormControl>
                      <FormDescription>Use percentages that add up to 100.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start date</FormLabel>
                        <FormControl>
                          <Input {...field} type="datetime-local" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>End date</FormLabel>
                        <FormControl>
                          <Input {...field} type="datetime-local" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="targetAudienceText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target audience JSON</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder='{"country":"TR","channel":"organic"}'
                          rows={5}
                        />
                      </FormControl>
                      <FormDescription>
                        Optional targeting metadata stored as JSON for downstream evaluation.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3">
                      <div className="space-y-1">
                        <FormLabel>Activate immediately</FormLabel>
                        <FormDescription>
                          Turn the rollout on as soon as the configuration saves.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? 'Saving...' : selectedFlag ? 'Save changes' : 'Create flag'}
                  </Button>
                  {selectedFlag ? (
                    <Button type="button" variant="outline" onClick={handleCreateNew}>
                      Cancel edit
                    </Button>
                  ) : null}
                </div>
              </form>
            </Form>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          {sortedFlags.length === 0 ? (
            <div className="admin-panel-card py-10">
              <AdminEmptyState
                icon={Flag}
                title="No feature flags yet"
                description="Create the first rollout flag to start managing experiments from the admin panel."
              />
            </div>
          ) : (
            sortedFlags.map((flag) => (
              <section key={flag.id} className="admin-panel-card overflow-hidden">
                <div className="flex flex-col gap-4 p-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-slate-900">{flag.name}</h2>
                        <Badge variant="outline" className={statusTone(flag)}>
                          {flag.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-500">
                        <span className="font-medium text-slate-700">{flag.key}</span>
                        {flag.description ? ` - ${flag.description}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right text-sm text-slate-500">
                        <p>Live rollout</p>
                        <p className="font-medium text-slate-700">
                          {flag.isActive ? 'Serving variants' : 'Paused'}
                        </p>
                      </div>
                      <Switch
                        checked={flag.isActive}
                        onCheckedChange={(nextValue) => {
                          void handleToggle(flag, nextValue);
                        }}
                        aria-label={`Toggle ${flag.name}`}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ['Variants', flag.variants.join(', ')],
                      ['Window start', formatDate(flag.startDate)],
                      ['Window end', formatDate(flag.endDate)],
                      [
                        'Audience',
                        flag.targetAudience && Object.keys(flag.targetAudience).length > 0
                          ? 'Targeted'
                          : 'All traffic',
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3"
                      >
                        <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                          {label}
                        </p>
                        <p className="mt-2 text-sm text-slate-700">{value}</p>
                      </div>
                    ))}
                  </div>

                  {flag.stats && flag.stats.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Variant</TableHead>
                          <TableHead>Assignments</TableHead>
                          <TableHead>Conversions</TableHead>
                          <TableHead>Conversion Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {flag.stats.map((stat) => (
                          <TableRow key={`${flag.id}-${stat.variant}`}>
                            <TableCell className="font-medium">{stat.variant}</TableCell>
                            <TableCell>{stat.total}</TableCell>
                            <TableCell>{stat.conversions}</TableCell>
                            <TableCell>{stat.conversionRate}%</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-sm text-slate-500">
                      No experiment traffic has been recorded for this flag yet.
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedFlag(flag);
                      }}
                    >
                      Edit flag
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        void handleToggle(flag, !flag.isActive);
                      }}
                    >
                      {flag.isActive ? 'Pause rollout' : 'Activate rollout'}
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-red-600 hover:text-red-700"
                      disabled={isDeleting === flag.id}
                      onClick={() => {
                        void handleDelete(flag);
                      }}
                    >
                      <Trash2 data-icon="inline-start" />
                      Delete
                    </Button>
                  </div>
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </AdminPageScaffold>
  );
}
