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
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">Review the changed fields before saving.</p>
        </div>
        <Badge variant="secondary">
          {diffRows.length} change{diffRows.length === 1 ? '' : 's'}
        </Badge>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[180px]">Field</TableHead>
            <TableHead>Before</TableHead>
            <TableHead>After</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {diffRows.map((row) => (
            <TableRow key={row.key}>
              <TableCell className="font-medium text-slate-900">{row.key}</TableCell>
              <TableCell className="text-xs whitespace-pre-wrap text-slate-500">
                {stringifyValue(row.before)}
              </TableCell>
              <TableCell className="text-xs whitespace-pre-wrap text-slate-900">
                {stringifyValue(row.after)}
              </TableCell>
            </TableRow>
          ))}
          {diffRows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center text-sm text-slate-500">
                No differences detected.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}
