'use client';

import { useState } from 'react';
import { ImageIcon, Link2, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AdminMediaPicker } from '@/features/admin/shared/components/AdminMediaPicker';
import type { ApiGalleryImage } from '@/lib/api-client';

export function AdminMediaField({
  label,
  value,
  onChange,
  helperText,
  pickerTitle = 'Choose media',
  pickerDescription = 'Pick an image from the shared media library.',
  placeholder = 'https://...',
  disabled = false,
  showUrlFallback = true,
  onSelectImage,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helperText?: string;
  pickerTitle?: string;
  pickerDescription?: string;
  placeholder?: string;
  disabled?: boolean;
  showUrlFallback?: boolean;
  onSelectImage?: (image: ApiGalleryImage) => void;
}) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1">
          <Label>{label}</Label>
          {helperText ? <p className="text-xs text-slate-500">{helperText}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPickerOpen(true)}
            disabled={disabled}
          >
            <ImageIcon className="mr-1 size-3.5" />
            Choose from library
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange('')}
              disabled={disabled}
            >
              <Trash2 className="mr-1 size-3.5" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {value ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="h-48 w-full object-cover" />
        </div>
      ) : (
        <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50">
          <div className="flex flex-col items-center gap-2 text-center">
            <Badge variant="outline">No media selected</Badge>
            <p className="text-sm text-slate-500">
              {showUrlFallback
                ? 'Choose an existing library asset or paste a URL.'
                : 'Choose an existing library asset or upload a new one in the picker.'}
            </p>
          </div>
        </div>
      )}

      {showUrlFallback ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium tracking-[0.12em] text-slate-500 uppercase">
            <Link2 className="size-3.5" />
            URL fallback
          </div>
          <Input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
          />
        </div>
      ) : null}

      <AdminMediaPicker
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        value={value}
        onSelect={(image) => {
          onChange(image.url);
          onSelectImage?.(image);
        }}
        onClear={value ? () => onChange('') : undefined}
        title={pickerTitle}
        description={pickerDescription}
      />
    </div>
  );
}
