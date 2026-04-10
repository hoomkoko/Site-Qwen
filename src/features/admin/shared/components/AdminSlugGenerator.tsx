'use client';

import { useState, useEffect, useCallback } from 'react';
import { Link2, Unlink2, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface AdminSlugGeneratorProps {
  /** Current slug value */
  value: string;
  /** Source text to generate slug from (e.g., title) */
  sourceText: string;
  /** Callback when slug changes */
  onChange: (slug: string) => void;
  /** Field label */
  label?: string;
  /** Whether to auto-generate initially */
  autoGenerate?: boolean;
  /** Prefix to prepend to generated slug */
  prefix?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Unique ID for the input */
  id?: string;
}

/**
 * Convert text to URL-friendly slug
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove non-word chars except spaces/dashes
    .replace(/[\s_-]+/g, '-') // Replace spaces, underscores, multiple dashes with single dash
    .replace(/^-+|-+$/g, '') // Trim leading/trailing dashes
    .replace(/[^\w-]/g, ''); // Remove any remaining non-word chars
}

/**
 * Shared slug generator component for admin editors.
 *
 * Features:
 * - Auto-generates slug from source text on first load (if autoGenerate=true)
 * - Toggle between linked (auto-sync) and manual (override) modes
 * - Visual indicator of sync state
 * - Regenerate button when in linked mode
 */
export function AdminSlugGenerator({
  value,
  sourceText,
  onChange,
  label = 'Slug',
  autoGenerate = true,
  prefix = '',
  placeholder = 'url-friendly-slug',
  id,
}: AdminSlugGeneratorProps) {
  const [isLinked, setIsLinked] = useState(autoGenerate && !value);
  const [hasBeenEdited, setHasBeenEdited] = useState(!!value);
  const [generatedSlug, setGeneratedSlug] = useState('');

  const fieldId = id ?? 'admin-slug';

  const fullPrefix = prefix ? `${prefix}/` : '';

  // Auto-generate slug when source text changes (only if linked)
  useEffect(() => {
    if (isLinked && sourceText) {
      const slug = slugify(sourceText);
      setGeneratedSlug(slug);
      onChange(slug);
    }
  }, [sourceText, isLinked, onChange]);

  // Initial auto-generation
  useEffect(() => {
    if (autoGenerate && !value && sourceText) {
      const slug = slugify(sourceText);
      setGeneratedSlug(slug);
      onChange(slug);
      setIsLinked(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleManualChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newSlug = slugify(e.target.value);
      setHasBeenEdited(true);
      setIsLinked(false);
      onChange(newSlug);
    },
    [onChange]
  );

  const handleToggleLinked = useCallback(() => {
    if (isLinked) {
      // Switching to manual: keep current value but stop auto-syncing
      setIsLinked(false);
      setHasBeenEdited(true);
    } else {
      // Switching to linked: regenerate from source
      const slug = slugify(sourceText);
      setGeneratedSlug(slug);
      onChange(slug);
      setIsLinked(true);
    }
  }, [isLinked, sourceText, onChange]);

  const handleRegenerate = useCallback(() => {
    if (sourceText) {
      const slug = slugify(sourceText);
      setGeneratedSlug(slug);
      onChange(slug);
    }
  }, [sourceText, onChange]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={fieldId}>{label}</Label>
        <div className="flex items-center gap-2">
          {isLinked ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1.5 text-xs text-emerald-600 hover:text-emerald-700"
              onClick={handleRegenerate}
            >
              <RefreshCw className="size-3" />
              Regenerate
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={`h-7 gap-1.5 text-xs ${isLinked ? 'text-slate-500 hover:text-slate-700' : 'text-primary hover:text-primary/80'}`}
            onClick={handleToggleLinked}
          >
            {isLinked ? (
              <>
                <Unlink2 className="size-3" />
                Custom
              </>
            ) : (
              <>
                <Link2 className="size-3" />
                Auto-generate
              </>
            )}
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-1 rounded-md border bg-slate-50 px-3 py-1 text-sm text-slate-500">
        <span className="truncate">{fullPrefix || '/'}</span>
        <Input
          id={fieldId}
          value={value}
          onChange={handleManualChange}
          placeholder={placeholder}
          className={`h-7 flex-1 border-0 bg-transparent p-0 text-sm font-medium text-slate-900 focus-visible:ring-0 focus-visible:ring-offset-0 ${
            isLinked ? 'text-emerald-700' : ''
          }`}
        />
      </div>
      {isLinked && (
        <p className="text-xs text-emerald-600">
          Auto-synced from source text. Click &ldquo;Custom&rdquo; to override.
        </p>
      )}
      {!isLinked && hasBeenEdited && (
        <p className="text-xs text-slate-500">
          Custom slug. Click &ldquo;Auto-generate&rdquo; to re-sync.
        </p>
      )}
    </div>
  );
}
