'use client';

import { useState } from 'react';
import { GripVertical, ImagePlus, Link2, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AdminMediaMultiPicker } from '@/features/admin/shared/components/AdminMediaMultiPicker';

function linesToList(value: string) {
  return value
    .split('\n')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function AdminMediaCollectionField({
  label,
  value,
  onChange,
  helperText,
  pickerTitle = 'Choose media',
  pickerDescription = 'Pick one or more images from the shared media library.',
  disabled = false,
  showUrlFallback = true,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  helperText?: string;
  pickerTitle?: string;
  pickerDescription?: string;
  disabled?: boolean;
  showUrlFallback?: boolean;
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
            <ImagePlus className="mr-1 size-3.5" />
            Choose from library
          </Button>
          {value.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange([])}
              disabled={disabled}
            >
              <Trash2 className="mr-1 size-3.5" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {value.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {value.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="overflow-hidden rounded-2xl border border-slate-200"
            >
              <div className="relative aspect-[4/3] bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`${label} ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">#{index + 1}</Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled || index === 0}
                      onClick={() => {
                        const next = [...value];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        onChange(next);
                      }}
                    >
                      <GripVertical className="size-3.5 rotate-90" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled || index === value.length - 1}
                      onClick={() => {
                        const next = [...value];
                        [next[index], next[index + 1]] = [next[index + 1], next[index]];
                        onChange(next);
                      }}
                    >
                      <GripVertical className="size-3.5 -rotate-90" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled}
                      onClick={() =>
                        onChange(value.filter((_, entryIndex) => entryIndex !== index))
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <p className="truncate text-xs text-slate-500">{url}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50">
          <div className="space-y-2 text-center">
            <Badge variant="outline">No media selected</Badge>
            <p className="text-sm text-slate-500">
              {showUrlFallback
                ? 'Choose media from the library or paste URLs as a fallback.'
                : 'Choose media from the library or upload new assets in the picker.'}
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
          <Textarea
            rows={4}
            value={value.join('\n')}
            onChange={(event) => onChange(linesToList(event.target.value))}
            placeholder="One image URL per line"
            disabled={disabled}
          />
        </div>
      ) : null}

      <AdminMediaMultiPicker
        key={`${isPickerOpen ? 'open' : 'closed'}-${value.join('|')}`}
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        value={value}
        onSelect={(images) => onChange(images.map((image) => image.url))}
        onClear={value.length > 0 ? () => onChange([]) : undefined}
        title={pickerTitle}
        description={pickerDescription}
      />
    </div>
  );
}
