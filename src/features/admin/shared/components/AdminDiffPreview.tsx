import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function stringifyValue(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '-';
  }

  if (typeof value === 'string') {
    return value;
  }

  return JSON.stringify(value, null, 2);
}

export function AdminDiffPreview({
  before,
  after,
  title = 'Change preview',
}: {
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  title?: string;
}) {
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
  const diffRows = keys
    .map((key) => ({
      key,
      before: before?.[key],
      after: after?.[key],
    }))
    .filter((row) => JSON.stringify(row.before) !== JSON.stringify(row.after));

  return (
    <div className="admin-panel-card admin-diff-preview flex flex-col gap-4 rounded-[1.4rem] border p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">Review the changed fields before saving.</p>
        </div>
        <Badge variant={diffRows.length > 0 ? 'secondary' : 'outline'}>
          {diffRows.length} change{diffRows.length === 1 ? '' : 's'}
        </Badge>
      </div>

      {diffRows.length === 0 ? (
        <div className="flex min-h-28 items-center justify-center rounded-[1.15rem] border border-dashed border-slate-200/80 bg-slate-50/70 px-6 py-10 text-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-700">No differences detected.</p>
            <p className="text-xs text-slate-500">
              Make a change above to preview the before and after values here.
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[1.15rem] border border-slate-200/80 bg-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
          <Table>
            <TableHeader className="bg-gradient-to-r from-slate-50 via-white to-sky-50/60">
              <TableRow className="border-b border-slate-200/80 hover:bg-transparent">
                <TableHead className="w-[180px] px-4 py-3 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                  Field
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                  Before
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                  After
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {diffRows.map((row) => (
                <TableRow key={row.key} className="border-b border-slate-200/70 align-top">
                  <TableCell className="px-4 py-4 font-medium text-slate-900">{row.key}</TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/85 px-3 py-2.5 text-xs whitespace-pre-wrap text-slate-500">
                      {stringifyValue(row.before)}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="rounded-xl border border-sky-100 bg-sky-50/65 px-3 py-2.5 text-xs whitespace-pre-wrap text-slate-900">
                      {stringifyValue(row.after)}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
