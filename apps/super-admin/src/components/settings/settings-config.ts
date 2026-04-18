import type {
  SuperAdminFeatureFlagMutationInput,
  SuperAdminSettingsUpdateInput,
} from '@sealand/validation';

export const SETTINGS_TABS = [
  {
    id: 'workspace',
    label: 'Workspace',
    description: 'Shared operational defaults, compliance details, and environment posture.',
  },
  {
    id: 'branding',
    label: 'Branding',
    description: 'Public-facing brand defaults that shape SeaLand copy and fallback metadata.',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    description: 'Analytics, partner, and channel identifiers used across the storefront.',
  },
  {
    id: 'feature-flags',
    label: 'Feature Flags',
    description: 'Controlled rollout toggles with scheduling and allocation visibility.',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Operator-facing escalation and contact channels for support handoffs.',
  },
] as const;

export type SettingsTabId = (typeof SETTINGS_TABS)[number]['id'];
export type ManagedSettingKey = keyof SuperAdminSettingsUpdateInput;

export interface SettingsFieldDefinition {
  key: ManagedSettingKey;
  label: string;
  description: string;
  placeholder?: string;
  input?: 'text' | 'email' | 'url' | 'textarea';
}

export const SETTINGS_FIELDS_BY_TAB: Readonly<
  Record<Exclude<SettingsTabId, 'feature-flags'>, readonly SettingsFieldDefinition[]>
> = {
  workspace: [
    {
      key: 'default_currency',
      label: 'Default currency',
      description: 'Shared storefront currency code used when a tour does not override it.',
      placeholder: 'TRY',
    },
    {
      key: 'tursab_license',
      label: 'TURSAB license',
      description: 'Compliance credential shown in trust surfaces and operator references.',
      placeholder: '14124',
    },
    {
      key: 'company_address',
      label: 'Company address',
      description: 'Registered business address used in legal, footer, and invoice references.',
      placeholder: 'Hobyar, Ankara Caddesi...',
      input: 'textarea',
    },
  ],
  branding: [
    {
      key: 'site_name',
      label: 'Site name',
      description: 'Primary SeaLand brand label used in shell copy and metadata fallbacks.',
      placeholder: 'SeaLand Trip',
    },
    {
      key: 'meta_description',
      label: 'Default meta description',
      description: 'Fallback SEO description when campaign or tour pages do not provide one.',
      placeholder: 'Premium tours and experiences across Istanbul and Turkey.',
      input: 'textarea',
    },
  ],
  integrations: [
    {
      key: 'google_analytics_id',
      label: 'Google Analytics ID',
      description: 'Public storefront analytics identifier.',
      placeholder: 'G-XXXXXXXXXX',
    },
    {
      key: 'google_tag_manager_id',
      label: 'Google Tag Manager ID',
      description: 'Container identifier used for shared storefront tags.',
      placeholder: 'GTM-XXXXXXX',
    },
    {
      key: 'tripadvisor_url',
      label: 'TripAdvisor URL',
      description: 'SeaLand review profile shown on trust and marketing surfaces.',
      placeholder: 'https://www.tripadvisor.com/...',
      input: 'url',
    },
    {
      key: 'getyourguide_id',
      label: 'GetYourGuide partner ID',
      description: 'Partner identifier used when channel and growth teams sync campaigns.',
      placeholder: 's259500',
    },
  ],
  notifications: [
    {
      key: 'contact_email',
      label: 'Contact email',
      description: 'Primary operational inbox for support escalations and storefront contact CTAs.',
      placeholder: 'ops@sealandtrip.com',
      input: 'email',
    },
    {
      key: 'whatsapp_number',
      label: 'WhatsApp number',
      description: 'Digits-only preferred for the operator handoff CTA and chat workflows.',
      placeholder: '905439366370',
    },
    {
      key: 'phone_number',
      label: 'Phone number',
      description: 'Voice channel shown when a live callback is the preferred resolution path.',
      placeholder: '+90 543 936 63 70',
    },
  ],
};

export const ALL_SETTINGS_KEYS = Object.values(SETTINGS_FIELDS_BY_TAB)
  .flat()
  .map((field) => field.key) as ManagedSettingKey[];

export const DEFAULT_FEATURE_FLAG_FORM: SuperAdminFeatureFlagMutationInput = {
  key: '',
  name: '',
  description: '',
  variants: ['control', 'variant-a'],
  allocation: {
    control: 50,
    'variant-a': 50,
  },
  isActive: false,
  startDate: null,
  endDate: null,
};

export function isSettingsTabId(value: string | null | undefined): value is SettingsTabId {
  return SETTINGS_TABS.some((tab) => tab.id === value);
}

export function getSettingsTab(tab: SettingsTabId) {
  return SETTINGS_TABS.find((item) => item.id === tab) ?? SETTINGS_TABS[0];
}

export function buildFeatureFlagFormState(
  input?: Partial<SuperAdminFeatureFlagMutationInput> | null
): SuperAdminFeatureFlagMutationInput {
  if (!input) {
    return DEFAULT_FEATURE_FLAG_FORM;
  }

  const variants = input.variants?.length ? input.variants : DEFAULT_FEATURE_FLAG_FORM.variants;
  const allocationEntries = variants.map((variant, index) => {
    const fallback = Math.floor(100 / variants.length);
    const isLast = index === variants.length - 1;
    const usedBefore = variants
      .slice(0, index)
      .reduce(
        (sum, key) =>
          sum + (input.allocation?.[key] ?? DEFAULT_FEATURE_FLAG_FORM.allocation[key] ?? fallback),
        0
      );
    const value =
      input.allocation?.[variant] ??
      DEFAULT_FEATURE_FLAG_FORM.allocation[variant] ??
      (isLast ? Math.max(0, 100 - usedBefore) : fallback);

    return [variant, value] as const;
  });

  return {
    key: input.key ?? '',
    name: input.name ?? '',
    description: input.description ?? '',
    variants,
    allocation: Object.fromEntries(allocationEntries),
    isActive: input.isActive ?? false,
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
  };
}

export function toDatetimeLocalValue(value: string | null | undefined) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
