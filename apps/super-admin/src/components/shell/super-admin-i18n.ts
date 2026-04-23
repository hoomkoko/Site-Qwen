'use client';

import { useEffect, useState } from 'react';

export type SuperAdminUiLanguage = 'en' | 'tr';

const LANGUAGE_STORAGE_KEY = 'super-admin-ui-language';

const LABELS: Record<SuperAdminUiLanguage, Record<string, string>> = {
  en: {},
  tr: {
    Dashboard: 'Panel',
    Tours: 'Turlar',
    'All Tours': 'Tüm Turlar',
    'New Tour': 'Yeni Tur',
    Homepage: 'Ana Sayfa',
    'Homepage Editor': 'Ana Sayfa Editörü',
    'Media Library': 'Medya Kütüphanesi',
    'Categories & Destinations': 'Kategoriler ve Destinasyonlar',
    Categories: 'Kategoriler',
    Destinations: 'Destinasyonlar',
    Bookings: 'Rezervasyonlar',
    'Users & Roles': 'Kullanıcılar ve Roller',
    Settings: 'Ayarlar',
    'Pickup Zones': 'Alım Bölgeleri',
    'Season Plans': 'Sezon Planları',
    'Age Ranges': 'Yaş Aralıkları',
    'Season Presets': 'Sezon Hazır Ayarları',
    Catalog: 'Katalog',
    Options: 'Seçenekler',
    Taxonomy: 'Taksonomi',
    Media: 'Medya',
    New: 'Yeni',
    Preview: 'Önizleme',
    'Users & Access': 'Kullanıcılar ve Erişim',
    'Open command menu': 'Komut menüsünü aç',
    'Search routes, tools, and commands': 'Sayfa, araç ve komut ara',
    Activity: 'Aktivite',
    'Mark all read': 'Tümünü okundu işaretle',
    'Open bookings': 'Rezervasyonları aç',
    'Platform settings': 'Platform ayarları',
    'Sign out': 'Çıkış yap',
    'Skip to main content': 'Ana içeriğe geç',
    'SeaLand internal operating system': 'SeaLand iç operasyon sistemi',
    'Toggle navigation': 'Gezinmeyi aç/kapat',
    'Close navigation': 'Gezinmeyi kapat',
    'Primary navigation': 'Ana gezinme',
    'Close menu': 'Menüyü kapat',
    Close: 'Kapat',
    Role: 'Rol',
    Environment: 'Ortam',
    'Interface language': 'Arayüz dili',
  },
};

export function translateShellLabel(language: SuperAdminUiLanguage, englishLabel: string) {
  if (language === 'en') return englishLabel;
  return LABELS.tr[englishLabel] ?? englishLabel;
}

function normalizeLanguage(value: string | null | undefined): SuperAdminUiLanguage {
  return value === 'tr' ? 'tr' : 'en';
}

export function useSuperAdminUiLanguage() {
  const [language, setLanguageState] = useState<SuperAdminUiLanguage>('en');

  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        setLanguageState(normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY)));
      } catch {
        // ignore storage errors
      }
    }, 0);

    return () => window.clearTimeout(handle);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (next: SuperAdminUiLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return { language, setLanguage };
}
