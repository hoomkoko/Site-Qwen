'use client';

import { useEffect, useMemo, useState, type HTMLInputTypeAttribute } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { BriefcaseBusiness, Globe, Link2, Search } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';
import {
  AdminDiffPreview,
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminStickySaveBar,
  AdminUnsavedChangesDialog,
  AdminWorkspaceScaffold,
} from '@/features/admin/shared/components';
import { useAdminSettingsMutation, useAdminSettingsQuery } from '@/features/admin/settings/queries';

const optionalText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer.`);

const optionalEmail = z.union([
  z.literal(''),
  z.string().trim().email('Enter a valid email address.'),
]);

const optionalUrl = z.union([z.literal(''), z.string().trim().url('Enter a valid URL.')]);

const siteSettingsSchema = z.object({
  site_name: optionalText(120),
  contact_email: optionalEmail,
  whatsapp_number: optionalText(40),
  phone_number: optionalText(40),
  meta_description: optionalText(300),
  google_analytics_id: optionalText(60),
  google_tag_manager_id: optionalText(60),
  default_currency: optionalText(3),
  tursab_license: optionalText(60),
  company_address: optionalText(300),
  tripadvisor_url: optionalUrl,
  getyourguide_id: optionalText(80),
});

type SiteSettingsFormValues = z.infer<typeof siteSettingsSchema>;

type SettingsField = {
  key: keyof SiteSettingsFormValues;
  label: string;
  placeholder?: string;
  description?: string;
  input?: 'input' | 'textarea';
  type?: HTMLInputTypeAttribute;
};

type SettingsSection = {
  id: string;
  title: string;
  description: string;
  icon: typeof Globe;
  fields: SettingsField[];
};

const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: 'general',
    title: 'General',
    description: 'Core brand and contact defaults that appear across the storefront.',
    icon: Globe,
    fields: [
      {
        key: 'site_name',
        label: 'Site name',
        placeholder: 'SeaLand Trip',
        description: 'Used in the navbar, footer, and fallback page titles.',
      },
      {
        key: 'contact_email',
        label: 'Contact email',
        placeholder: 'info@sealandtrip.com',
        type: 'email',
        description: 'Primary inbox for public contact and operational handoffs.',
      },
      {
        key: 'whatsapp_number',
        label: 'WhatsApp number',
        placeholder: '905439366370',
        description: 'Digits only is best for share links and CTA buttons.',
      },
      {
        key: 'phone_number',
        label: 'Phone number',
        placeholder: '+90 543 936 63 70',
        description: 'Shown on support surfaces where a human callback is needed.',
      },
    ],
  },
  {
    id: 'seo',
    title: 'SEO',
    description: 'Default metadata and analytics identifiers for public pages.',
    icon: Search,
    fields: [
      {
        key: 'meta_description',
        label: 'Default meta description',
        placeholder: 'Best tours and activities in Istanbul and Turkey.',
        input: 'textarea',
        description: 'Fallback description when a page does not define its own SEO copy.',
      },
      {
        key: 'google_analytics_id',
        label: 'Google Analytics ID',
        placeholder: 'G-XXXXXXXXXX',
      },
      {
        key: 'google_tag_manager_id',
        label: 'Google Tag Manager ID',
        placeholder: 'GTM-XXXXXXX',
      },
    ],
  },
  {
    id: 'business',
    title: 'Business',
    description: 'Commercial defaults and compliance information used in operations.',
    icon: BriefcaseBusiness,
    fields: [
      {
        key: 'default_currency',
        label: 'Default currency',
        placeholder: 'EUR',
        description: 'Use a 3-letter ISO code.',
      },
      {
        key: 'tursab_license',
        label: 'TURSAB license number',
        placeholder: '14124',
      },
      {
        key: 'company_address',
        label: 'Company address',
        placeholder: 'Hobyar, Ankara Caddesi...',
        input: 'textarea',
      },
    ],
  },
  {
    id: 'integrations',
    title: 'Integrations',
    description: 'External profiles and partner identifiers used by growth channels.',
    icon: Link2,
    fields: [
      {
        key: 'tripadvisor_url',
        label: 'TripAdvisor review URL',
        placeholder: 'https://www.tripadvisor.com/...',
        type: 'url',
      },
      {
        key: 'getyourguide_id',
        label: 'GetYourGuide partner ID',
        placeholder: 's259500',
      },
    ],
  },
];

const DEFAULT_SETTINGS_VALUES: SiteSettingsFormValues = {
  site_name: '',
  contact_email: '',
  whatsapp_number: '',
  phone_number: '',
  meta_description: '',
  google_analytics_id: '',
  google_tag_manager_id: '',
  default_currency: '',
  tursab_license: '',
  company_address: '',
  tripadvisor_url: '',
  getyourguide_id: '',
};

const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS_VALUES) as Array<keyof SiteSettingsFormValues>;

function toFormValues(settings: Record<string, string> = {}): SiteSettingsFormValues {
  return SETTINGS_KEYS.reduce(
    (accumulator, key) => {
      accumulator[key] = settings[key] ?? DEFAULT_SETTINGS_VALUES[key];
      return accumulator;
    },
    { ...DEFAULT_SETTINGS_VALUES }
  );
}

function toDiffLabel(value: string) {
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function maskValue(value: string) {
  if (!value) {
    return 'Not set';
  }

  if (value.length <= 4) {
    return '****';
  }

  return `${value.slice(0, 2)}****${value.slice(-2)}`;
}

export default function SiteSettingsEditor() {
  const settingsQuery = useAdminSettingsQuery();
  const saveSettingsMutation = useAdminSettingsMutation();
  const [activeSectionId, setActiveSectionId] = useState(SETTINGS_SECTIONS[0]?.id ?? 'general');
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const form = useForm<SiteSettingsFormValues>({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: DEFAULT_SETTINGS_VALUES,
    mode: 'onBlur',
  });

  const savedSnapshot = useMemo(
    () => toFormValues(settingsQuery.data?.settings),
    [settingsQuery.data?.settings]
  );

  const currentValues = useWatch({ control: form.control });
  const dirtyKeys = useMemo(
    () =>
      SETTINGS_KEYS.filter((key) => {
        return Boolean(form.formState.dirtyFields[key]);
      }),
    [form.formState.dirtyFields]
  );

  const diffBefore = useMemo(
    () => Object.fromEntries(dirtyKeys.map((key) => [toDiffLabel(key), savedSnapshot[key] ?? ''])),
    [dirtyKeys, savedSnapshot]
  );

  const diffAfter = useMemo(
    () => Object.fromEntries(dirtyKeys.map((key) => [toDiffLabel(key), currentValues[key] ?? ''])),
    [currentValues, dirtyKeys]
  );

  useEffect(() => {
    form.reset(savedSnapshot);
  }, [form, savedSnapshot]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!form.formState.isDirty) {
        return;
      }

      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [form.formState.isDirty]);

  const handleSave = form.handleSubmit(async (values) => {
    const payload = Object.fromEntries(
      SETTINGS_KEYS.map((key) => [key, values[key].trim()])
    ) as Record<string, string>;

    try {
      const response = await saveSettingsMutation.mutateAsync(payload);
      const nextValues = toFormValues(response.settings);
      form.reset(nextValues);
      setLastSavedAt(new Date());
      setShowUnsavedDialog(false);
      toast('Site settings saved', 'success');
    } catch {
      toast('Failed to save site settings', 'error');
    }
  });

  const handleDiscardChanges = () => {
    form.reset(savedSnapshot);
    setShowUnsavedDialog(false);
    toast('Unsaved changes discarded', 'info');
  };

  const effectiveLastSavedAt = useMemo(() => {
    if (lastSavedAt) {
      return lastSavedAt;
    }

    if (settingsQuery.dataUpdatedAt > 0) {
      return new Date(settingsQuery.dataUpdatedAt);
    }

    return null;
  }, [lastSavedAt, settingsQuery.dataUpdatedAt]);

  const settingsHistory = settingsQuery.data?.history ?? [];
  const activeSection = useMemo(
    () =>
      SETTINGS_SECTIONS.find((section) => section.id === activeSectionId) ?? SETTINGS_SECTIONS[0],
    [activeSectionId]
  );
  const activeSectionDirtyCount = useMemo(
    () => activeSection.fields.filter((field) => dirtyKeys.includes(field.key)).length,
    [activeSection.fields, dirtyKeys]
  );
  const publicFieldCount = useMemo(
    () => SETTINGS_KEYS.filter((key) => settingsQuery.data?.descriptors?.[key]?.isPublic).length,
    [settingsQuery.data?.descriptors]
  );
  const privateFieldCount = SETTINGS_KEYS.length - publicFieldCount;
  const maskedFieldCount = useMemo(
    () => SETTINGS_KEYS.filter((key) => settingsQuery.data?.descriptors?.[key]?.masked).length,
    [settingsQuery.data?.descriptors]
  );
  const latestHistoryEntry = settingsHistory[0] ?? null;
  const latestChangedKeys = useMemo(() => {
    const metadata = (latestHistoryEntry?.metadata ?? {}) as Record<string, unknown>;
    return Array.isArray(metadata.keys) ? metadata.keys.map((value) => String(value)) : [];
  }, [latestHistoryEntry]);
  const navItems = useMemo(
    () =>
      SETTINGS_SECTIONS.map((section) => {
        const Icon = section.icon;
        const dirtyCount = section.fields.filter((field) => dirtyKeys.includes(field.key)).length;

        return {
          id: section.id,
          label: (
            <span className="flex items-center gap-2">
              <Icon className="size-4" />
              <span>{section.title}</span>
            </span>
          ),
          active: section.id === activeSection.id,
          status: dirtyCount > 0 ? `${dirtyCount} changed` : undefined,
          onSelect: () => setActiveSectionId(section.id),
        };
      }),
    [activeSection.id, dirtyKeys]
  );

  if (settingsQuery.isPending) {
    return <AdminLoadingState label="Loading site settings..." />;
  }

  if (settingsQuery.error) {
    return (
      <AdminErrorState
        title="Settings unavailable"
        message="The site settings editor could not be loaded."
        onRetry={() => {
          void settingsQuery.refetch();
        }}
      />
    );
  }

  return (
    <>
      <AdminWorkspaceScaffold
        eyebrow="Configuration"
        title="Site Settings"
        description="Keep your contact, SEO, business, and partner defaults aligned across the storefront and admin."
        meta={
          <>
            <Badge variant="secondary">{SETTINGS_SECTIONS.length} sections</Badge>
            <Badge variant="outline">{SETTINGS_KEYS.length} config keys</Badge>
            {dirtyKeys.length > 0 ? (
              <Badge variant="outline">{dirtyKeys.length} unsaved</Badge>
            ) : (
              <Badge variant="success">In sync</Badge>
            )}
          </>
        }
        navItems={navItems}
        navTitle="Setting sections"
        navIntro="Move through site defaults, SEO, business, and partner integrations from one shared config workspace."
        inspectorTitle="Config status"
        inspector={
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Sync status
              </p>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <p>
                  {dirtyKeys.length > 0
                    ? `${dirtyKeys.length} unsaved fields`
                    : 'All changes saved'}
                </p>
                <p>
                  Last saved:{' '}
                  {effectiveLastSavedAt
                    ? effectiveLastSavedAt.toLocaleString()
                    : 'Not yet recorded'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Field coverage
              </p>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <p>{publicFieldCount} public fields</p>
                <p>{privateFieldCount} private fields</p>
                <p>{maskedFieldCount} masked values</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Active section
                </p>
                <Badge variant="secondary">{activeSection.fields.length} fields</Badge>
              </div>
              <div className="mt-3 space-y-2">
                <p className="font-medium text-slate-900">{activeSection.title}</p>
                <p className="text-sm text-slate-600">{activeSection.description}</p>
                {activeSectionDirtyCount > 0 ? (
                  <Badge variant="outline">{activeSectionDirtyCount} changed</Badge>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Latest write
              </p>
              {latestHistoryEntry ? (
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <p className="font-medium text-slate-900">
                    {latestHistoryEntry.userEmail || 'Unknown admin'}
                  </p>
                  <p>
                    {latestHistoryEntry.createdAt
                      ? new Date(latestHistoryEntry.createdAt).toLocaleString()
                      : 'Unknown time'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{latestHistoryEntry.action}</Badge>
                    {latestChangedKeys.slice(0, 3).map((key) => (
                      <Badge key={key} variant="outline">
                        {toDiffLabel(key)}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No recent settings history has been recorded yet.
                </p>
              )}
            </div>
          </div>
        }
      >
        <Form {...form}>
          <form
            className="flex flex-col gap-6"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSave();
            }}
          >
            <AdminFormSection
              title={activeSection.title}
              description={activeSection.description}
              actions={
                <>
                  <Badge variant="secondary">{activeSection.fields.length} fields</Badge>
                  {activeSectionDirtyCount > 0 ? (
                    <Badge variant="outline">{activeSectionDirtyCount} changed</Badge>
                  ) : null}
                </>
              }
              footer={
                <p className="text-sm text-slate-500">
                  These values are persisted through the shared admin settings API and immediately
                  become the new source of truth for connected surfaces.
                </p>
              }
            >
              <div className="grid gap-4 md:grid-cols-2">
                {activeSection.fields.map((fieldDefinition) => (
                  <FormField
                    key={fieldDefinition.key}
                    control={form.control}
                    name={fieldDefinition.key}
                    render={({ field }) => {
                      const descriptor = settingsQuery.data?.descriptors?.[fieldDefinition.key];

                      return (
                        <FormItem
                          className={
                            fieldDefinition.input === 'textarea' ? 'md:col-span-2' : undefined
                          }
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <FormLabel>{fieldDefinition.label}</FormLabel>
                            {descriptor?.isPublic ? (
                              <Badge variant="outline">Public</Badge>
                            ) : (
                              <Badge variant="secondary">Private</Badge>
                            )}
                            {descriptor?.source ? (
                              <Badge variant="outline">{descriptor.source}</Badge>
                            ) : null}
                            {descriptor?.masked ? <Badge variant="outline">Masked</Badge> : null}
                          </div>
                          <FormControl>
                            {fieldDefinition.input === 'textarea' ? (
                              <Textarea
                                {...field}
                                placeholder={fieldDefinition.placeholder}
                                className="min-h-[112px] resize-y"
                              />
                            ) : (
                              <Input
                                {...field}
                                type={
                                  descriptor?.masked ? 'password' : (fieldDefinition.type ?? 'text')
                                }
                                placeholder={fieldDefinition.placeholder}
                                autoComplete="off"
                              />
                            )}
                          </FormControl>
                          {fieldDefinition.description ? (
                            <FormDescription>{fieldDefinition.description}</FormDescription>
                          ) : null}
                          {descriptor ? (
                            <p className="text-xs text-slate-500">
                              {descriptor.description || 'Shared admin setting'}
                              {descriptor.envVar ? ` - Env var: ${descriptor.envVar}` : ''}
                              {descriptor.masked && field.value
                                ? ` - Preview: ${maskValue(String(field.value))}`
                                : ''}
                            </p>
                          ) : null}
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                ))}
              </div>
            </AdminFormSection>

            <AdminFormSection
              title="Recent settings history"
              description="Review the latest admin-side settings writes and the keys that changed."
            >
              <div className="grid gap-3">
                {settingsHistory.length > 0 ? (
                  settingsHistory.map((entry) => {
                    const metadata = (entry.metadata ?? {}) as Record<string, unknown>;
                    const changedKeys = Array.isArray(metadata.keys)
                      ? metadata.keys.map((value) => String(value))
                      : [];

                    return (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-medium text-slate-900">
                              {entry.userEmail || 'Unknown admin'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {entry.createdAt
                                ? new Date(entry.createdAt).toLocaleString()
                                : 'Unknown time'}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary">{entry.action}</Badge>
                            {entry.sourceTag ? (
                              <Badge variant="outline">{entry.sourceTag}</Badge>
                            ) : null}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {changedKeys.length > 0 ? (
                            changedKeys.map((key) => (
                              <Badge key={key} variant="outline">
                                {toDiffLabel(key)}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-sm text-slate-500">
                              No field-level diff was stored for this change.
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-sm text-slate-500">
                    No recent settings history has been recorded yet.
                  </div>
                )}
              </div>
            </AdminFormSection>

            {dirtyKeys.length > 0 ? (
              <AdminDiffPreview
                before={diffBefore}
                after={diffAfter}
                title="Pending settings changes"
              />
            ) : null}

            <AdminStickySaveBar
              isDirty={form.formState.isDirty}
              isSaving={saveSettingsMutation.isPending}
              lastSavedAt={effectiveLastSavedAt}
              onSave={() => {
                void handleSave();
              }}
              onReset={() => {
                if (!form.formState.isDirty) {
                  return;
                }

                setShowUnsavedDialog(true);
              }}
              saveLabel="Save settings"
            />
          </form>
        </Form>
      </AdminWorkspaceScaffold>

      <AdminUnsavedChangesDialog
        open={showUnsavedDialog}
        onOpenChange={setShowUnsavedDialog}
        onSave={() => {
          void handleSave();
        }}
        onDiscard={handleDiscardChanges}
        isSaving={saveSettingsMutation.isPending}
        title="Discard unsaved settings?"
        description="Save the current draft before resetting, or discard the changes and restore the last saved settings snapshot."
        saveLabel="Save settings"
        discardLabel="Reset without saving"
      />
    </>
  );
}
