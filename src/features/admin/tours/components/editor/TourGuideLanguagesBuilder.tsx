import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

export interface TourGuideLanguage {
  language: string;
  inPerson: boolean;
  audio: boolean;
  written: boolean;
}

export interface TourGuideInfo {
  hasGuides: boolean;
  inPersonType: 'OFFICIAL' | 'INDEPENDENT' | 'NONE';
  supportedLangs: TourGuideLanguage[];
}

const defaultLanguage = (): TourGuideLanguage => ({
  language: '',
  inPerson: true,
  audio: false,
  written: false,
});

const defaultGuideInfo = (): TourGuideInfo => ({
  hasGuides: true,
  inPersonType: 'NONE',
  supportedLangs: [defaultLanguage()],
});

export function TourGuideLanguagesBuilder({
  value,
  onChange,
}: {
  value: TourGuideInfo | undefined;
  onChange: (value: TourGuideInfo) => void;
}) {
  const guideInfo = value ?? defaultGuideInfo();
  const supportedLangs = Array.isArray(guideInfo.supportedLangs) ? guideInfo.supportedLangs : [];

  const updateGuideInfo = (patch: Partial<TourGuideInfo>) => {
    onChange({ ...guideInfo, ...patch });
  };

  const updateLanguage = (index: number, patch: Partial<TourGuideLanguage>) => {
    updateGuideInfo({
      supportedLangs: supportedLangs.map((language, current) =>
        current === index ? { ...language, ...patch } : language
      ),
    });
  };

  const removeLanguage = (index: number) => {
    updateGuideInfo({
      supportedLangs:
        supportedLangs.length === 1
          ? [defaultLanguage()]
          : supportedLangs.filter((_, current) => current !== index),
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-[1fr,auto]">
        <div className="space-y-2">
          <Label htmlFor="tour-guide-type">Guide provider type</Label>
          <Select
            value={guideInfo.inPersonType}
            onValueChange={(value) =>
              updateGuideInfo({ inPersonType: value as TourGuideInfo['inPersonType'] })
            }
          >
            <SelectTrigger id="tour-guide-type">
              <SelectValue placeholder="Select guide provider type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NONE">No dedicated in-person guide</SelectItem>
              <SelectItem value="OFFICIAL">Official guide</SelectItem>
              <SelectItem value="INDEPENDENT">Independent host</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <div className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900">Guides available</p>
              <p className="text-xs text-slate-500">Show guide messaging on the public PDP.</p>
            </div>
            <Switch
              checked={guideInfo.hasGuides}
              onCheckedChange={(checked) => updateGuideInfo({ hasGuides: Boolean(checked) })}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Label>Supported languages</Label>
            <p className="text-muted-foreground text-sm">
              Define how each language is supported across in-person, audio, and written guidance.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              updateGuideInfo({ supportedLangs: [...supportedLangs, defaultLanguage()] })
            }
          >
            <Plus className="mr-2 size-4" />
            Add language
          </Button>
        </div>

        {supportedLangs.map((language, index) => (
          <div
            key={`guide-language-${index}`}
            className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {language.language.trim() || `Language ${index + 1}`}
                </p>
                <p className="text-xs text-slate-500">
                  Choose the support types available for this language.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => removeLanguage(index)}
              >
                <Trash2 className="mr-1 size-3.5" />
                Remove
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`guide-language-name-${index}`}>Language</Label>
              <Input
                id={`guide-language-name-${index}`}
                value={language.language}
                onChange={(event) => updateLanguage(index, { language: event.target.value })}
                placeholder="English"
              />
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                <span>In-person</span>
                <Switch
                  checked={language.inPerson}
                  onCheckedChange={(checked) =>
                    updateLanguage(index, { inPerson: Boolean(checked) })
                  }
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                <span>Audio guide</span>
                <Switch
                  checked={language.audio}
                  onCheckedChange={(checked) => updateLanguage(index, { audio: Boolean(checked) })}
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                <span>Written guide</span>
                <Switch
                  checked={language.written}
                  onCheckedChange={(checked) =>
                    updateLanguage(index, { written: Boolean(checked) })
                  }
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
