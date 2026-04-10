import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export interface TourAddon {
  label: string;
  price: number;
  perPerson: boolean;
}

const defaultAddon = (): TourAddon => ({
  label: '',
  price: 0,
  perPerson: false,
});

function toNumber(value: string) {
  return value.trim() ? Number(value) || 0 : 0;
}

export function TourAddonsBuilder({
  value,
  onChange,
}: {
  value: TourAddon[];
  onChange: (value: TourAddon[]) => void;
}) {
  const addons = Array.isArray(value) ? value : [];

  const updateAddon = (index: number, patch: Partial<TourAddon>) => {
    onChange(addons.map((addon, current) => (current === index ? { ...addon, ...patch } : addon)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Label>Add-ons</Label>
          <p className="text-muted-foreground text-sm">
            Configure upsells exactly how they are charged in the booking flow.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...addons, defaultAddon()])}
        >
          <Plus className="mr-2 size-4" />
          Add add-on
        </Button>
      </div>

      {addons.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-sm text-slate-500">
          No add-ons yet. Add extras like hotel transfer, drinks package, or private guide upgrades.
        </div>
      ) : null}

      {addons.map((addon, index) => (
        <div key={`addon-${index}`} className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {addon.label.trim() || `Add-on ${index + 1}`}
              </p>
              <p className="text-xs text-slate-500">
                {addon.perPerson ? 'Charged per person' : 'Charged once per booking'}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange(addons.filter((_, current) => current !== index))}
            >
              <Trash2 className="mr-1 size-3.5" />
              Remove
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr,180px]">
            <div className="space-y-2">
              <Label htmlFor={`addon-label-${index}`}>Label</Label>
              <Input
                id={`addon-label-${index}`}
                value={addon.label}
                onChange={(event) => updateAddon(index, { label: event.target.value })}
                placeholder="Hotel pickup"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`addon-price-${index}`}>Price</Label>
              <Input
                id={`addon-price-${index}`}
                type="number"
                min="0"
                step="0.01"
                value={addon.price || ''}
                onChange={(event) => updateAddon(index, { price: toNumber(event.target.value) })}
                placeholder="25"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
            <span>Per-person pricing</span>
            <Switch
              checked={addon.perPerson}
              onCheckedChange={(checked) => updateAddon(index, { perPerson: Boolean(checked) })}
            />
          </label>
        </div>
      ))}
    </div>
  );
}
