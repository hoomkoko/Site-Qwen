'use client';

import type { ColumnDef } from '@tanstack/react-table';

/**
 * Creates a sortable column definition for TanStack Table.
 * Use this instead of raw accessorKey columns for consistent sorting.
 */
export function sortableColumn<TData, TValue = unknown>(
  id: string,
  header: string,
  accessorFn: (row: TData) => TValue,
  cell: (info: { row: { original: TData }; getValue: () => TValue }) => React.ReactNode
): ColumnDef<TData, TValue> {
  return {
    id,
    header: ({ column }) => (
      <button
        type="button"
        className="hover:text-foreground -ml-3 flex items-center gap-1 px-3 py-1 text-left font-medium"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        {header}
        {column.getIsSorted() === 'asc' ? (
          <span aria-hidden="true" className="text-xs">
            ↑
          </span>
        ) : column.getIsSorted() === 'desc' ? (
          <span aria-hidden="true" className="text-xs">
            ↓
          </span>
        ) : (
          <span aria-hidden="true" className="text-muted-foreground/40 text-xs">
            ↕
          </span>
        )}
      </button>
    ),
    accessorFn,
    cell: ({ row, getValue }) => cell({ row, getValue }),
  };
}
