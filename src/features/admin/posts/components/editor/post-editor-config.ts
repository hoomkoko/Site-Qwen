import type { ComponentType } from 'react';
import { HelpCircle, ImageIcon, Layers, List, Quote, Type } from 'lucide-react';

export interface FaqItem {
  q?: string;
  a?: string;
}

export type Block =
  | { type: 'text'; value: { text?: string } }
  | { type: 'heading'; value: { text?: string; level?: number } }
  | { type: 'image'; value: { url?: string; alt?: string } }
  | { type: 'gallery'; value: { images?: string[] } }
  | { type: 'slider'; value: { images?: string[] } }
  | { type: 'quote'; value: { text?: string; author?: string } }
  | { type: 'list'; value: { items?: string[] } }
  | { type: 'faq'; value: { items?: FaqItem[] } };

export interface PostData {
  id: string | null;
  title: string;
  slug: string;
  content: string;
  image: string;
  status: string;
  categories: string[];
  meta_description: string;
  focus_keyphrase: string;
  canonical_url: string;
  og_image: string;
  seo_score: string;
  readability_score: string;
  is_cornerstone: boolean;
  author: string;
  date: string;
  location: string;
}

export const defaultPost = (user?: { name: string }): PostData => ({
  id: null,
  title: '',
  slug: '',
  content: '[]',
  image: '',
  status: 'draft',
  categories: [],
  meta_description: '',
  focus_keyphrase: '',
  canonical_url: '',
  og_image: '',
  seo_score: 'needs_improvement',
  readability_score: 'needs_improvement',
  is_cornerstone: false,
  author: user?.name || 'Admin',
  date: new Date().toISOString().split('T')[0],
  location: '',
});

export const blockTypes: Array<{
  type: Block['type'];
  label: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { type: 'text', label: 'Text Block', icon: Type },
  { type: 'heading', label: 'Heading', icon: Type },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'gallery', label: 'Gallery', icon: Layers },
  { type: 'slider', label: 'Slider', icon: Layers },
  { type: 'quote', label: 'Quote', icon: Quote },
  { type: 'list', label: 'List', icon: List },
  { type: 'faq', label: 'FAQ', icon: HelpCircle },
];

export function slugifyPostTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
