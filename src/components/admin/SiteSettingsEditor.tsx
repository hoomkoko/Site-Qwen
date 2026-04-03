'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '@/lib/api-client';
import {
  Globe,
  Mail,
  Phone,
  Search,
  Briefcase,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';

/* ── Section definition ── */
interface SettingsField {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'email' | 'url';
}

interface SettingsSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  fields: SettingsField[];
}

const sections: SettingsSection[] = [
  {
    id: 'general',
    title: 'General',
    icon: <Globe size={18} />,
    fields: [
      { key: 'site_name', label: 'Site Name', placeholder: 'SeaLand Trip' },
      {
        key: 'contact_email',
        label: 'Contact Email',
        placeholder: 'info@sealandtrip.com',
        type: 'email',
      },
      { key: 'whatsapp_number', label: 'WhatsApp Number', placeholder: '905439366370' },
      { key: 'phone_number', label: 'Phone Number', placeholder: '+90 543 936 63 70' },
    ],
  },
  {
    id: 'seo',
    title: 'SEO',
    icon: <Search size={18} />,
    fields: [
      {
        key: 'meta_description',
        label: 'Default Meta Description',
        placeholder: 'Best tours and activities in Istanbul and Turkey…',
      },
      { key: 'google_analytics_id', label: 'Google Analytics ID', placeholder: 'G-XXXXXXXXXX' },
      { key: 'google_tag_manager_id', label: 'Google Tag Manager ID', placeholder: 'GTM-XXXXXXX' },
    ],
  },
  {
    id: 'business',
    title: 'Business',
    icon: <Briefcase size={18} />,
    fields: [
      { key: 'default_currency', label: 'Default Currency', placeholder: 'EUR' },
      { key: 'tursab_license', label: 'TURSAB License Number', placeholder: '14124' },
      { key: 'company_address', label: 'Company Address', placeholder: 'Hobyar, Ankara Caddesi…' },
    ],
  },
  {
    id: 'integrations',
    title: 'Integrations',
    icon: <Link2 size={18} />,
    fields: [
      {
        key: 'tripadvisor_url',
        label: 'TripAdvisor Review URL',
        placeholder: 'https://www.tripadvisor.com/…',
        type: 'url',
      },
      { key: 'getyourguide_id', label: 'GetYourGuide Partner ID', placeholder: 's259500' },
    ],
  },
];

export default function SiteSettingsEditor() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await adminApi.getSettings();
      setSettings(data.settings);
    } catch {
      setToast({ type: 'error', message: 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const saveSection = async (section: SettingsSection) => {
    setSaving(section.id);
    try {
      const payload: Record<string, string> = {};
      for (const f of section.fields) {
        payload[f.key] = settings[f.key] ?? '';
      }
      const data = await adminApi.updateSettings(payload);
      setSettings(data.settings);
      setToast({ type: 'success', message: `${section.title} settings saved` });
    } catch {
      setToast({
        type: 'error',
        message: `Failed to save ${section.title.toLowerCase()} settings`,
      });
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <section>
        <div className="screen-header">
          <h1>Site Settings</h1>
          <p>Manage your site configuration</p>
        </div>
        <div style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
          <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="screen-header">
        <h1>Site Settings</h1>
        <p>Manage your site configuration</p>
      </div>

      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 20px',
            borderRadius: 14,
            background: toast.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: toast.type === 'success' ? '#166534' : '#991b1b',
            fontWeight: 600,
            fontSize: '0.9rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {sections.map((section) => (
          <div key={section.id} className="data-card">
            <div className="card-header" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {section.icon}
                {section.title}
              </h2>
              <button
                className="bg-primary inline-flex items-center gap-1.5 rounded-xl border-0 px-5 py-2.5 text-[0.85rem] font-bold text-white transition-opacity disabled:cursor-not-allowed"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '0.6rem 1.2rem',
                  borderRadius: 12,
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  opacity: saving === section.id ? 0.7 : 1,
                }}
                disabled={saving === section.id}
                onClick={() => saveSection(section)}
              >
                {saving === section.id ? (
                  <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Save size={14} />
                )}
                {saving === section.id ? 'Saving…' : 'Save'}
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1.25rem',
              }}
            >
              {section.fields.map((field) => (
                <div key={field.key} className="form-group" style={{ marginBottom: 0 }}>
                  <label>{field.label}</label>
                  <input
                    type={field.type || 'text'}
                    value={settings[field.key] ?? ''}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1rem',
                      border: '2px solid #f1f5f9',
                      borderRadius: 12,
                      fontSize: '0.9rem',
                      fontWeight: 500,
                      outline: 'none',
                      transition: 'border-color 0.2s',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = '#f1f5f9';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </section>
  );
}
