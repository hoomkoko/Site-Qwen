'use client';

import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function AdminDataTable<TData>({
  columns,
  data,
  emptyMessage = 'No results found.',
}: {
  columns: ColumnDef<TData>[];
  data: TData[];
  emptyMessage?: string;
}) {
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="admin-data-table overflow-hidden rounded-[1.35rem] border border-[color:var(--admin-border)] bg-[var(--admin-surface-strong)] shadow-[var(--admin-shadow-sm)]">
      <Table className="border-separate border-spacing-0">
        <TableHeader className="bg-[linear-gradient(180deg,rgba(247,250,252,0.96),rgba(242,246,249,0.96))]">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-b border-slate-200/80 hover:bg-transparent"
            >
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className="px-4 py-3 text-left text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row, index) => (
              <TableRow
                key={row.id}
                className={
                  index % 2 === 1
                    ? 'border-b border-slate-200/70 bg-[rgba(248,251,253,0.7)] hover:bg-[rgba(240,249,255,0.94)]'
                    : 'border-b border-slate-200/70 hover:bg-[rgba(240,249,255,0.94)]'
                }
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-4 align-top">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="px-4 py-12 text-center text-sm text-slate-400"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
