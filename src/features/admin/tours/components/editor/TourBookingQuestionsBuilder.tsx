import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export interface TourBookingQuestion {
  question: string;
  required: boolean;
}

const defaultQuestion = (): TourBookingQuestion => ({
  question: '',
  required: true,
});

export function TourBookingQuestionsBuilder({
  value,
  onChange,
}: {
  value: TourBookingQuestion[];
  onChange: (value: TourBookingQuestion[]) => void;
}) {
  const questions = Array.isArray(value) ? value : [];

  const updateQuestion = (index: number, patch: Partial<TourBookingQuestion>) => {
    onChange(
      questions.map((question, current) =>
        current === index ? { ...question, ...patch } : question
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Label>Booking questions</Label>
          <p className="text-muted-foreground text-sm">
            Ask only what operations or suppliers actually need before departure.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...questions, defaultQuestion()])}
        >
          <Plus className="mr-2 size-4" />
          Add question
        </Button>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-sm text-slate-500">
          No booking questions yet. Add traveler details only when they are actually required.
        </div>
      ) : null}

      {questions.map((question, index) => (
        <div
          key={`booking-question-${index}`}
          className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {question.question.trim() || `Question ${index + 1}`}
              </p>
              <p className="text-xs text-slate-500">
                {question.required ? 'Required at booking' : 'Optional at booking'}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange(questions.filter((_, current) => current !== index))}
            >
              <Trash2 className="mr-1 size-3.5" />
              Remove
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`booking-question-input-${index}`}>Question</Label>
            <Input
              id={`booking-question-input-${index}`}
              value={question.question}
              onChange={(event) => updateQuestion(index, { question: event.target.value })}
              placeholder="Passport number"
            />
          </div>

          <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
            <span>Required field</span>
            <Switch
              checked={question.required}
              onCheckedChange={(checked) => updateQuestion(index, { required: Boolean(checked) })}
            />
          </label>
        </div>
      ))}
    </div>
  );
}
