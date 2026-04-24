'use client';

import Link from 'next/link';
import { Fragment, useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';

import { SeverityBadge } from '@/components/ui/control-plane-primitives';
import type { DashboardTaskOrderInput } from '@/lib/super-admin-dashboard-logic';

export interface PendingTaskRow extends DashboardTaskOrderInput {
  title: string;
  category: string;
  status: string;
  owner: string;
  context: string;
  ageLabel: string;
  href: string;
  severity: 'blocker' | 'warning' | 'info';
}

type SavedView = 'all' | 'booking-issues' | 'broken-media' | 'draft-tours' | 'low-readiness';

const SAVED_VIEWS: Array<{ id: SavedView; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'booking-issues', label: 'Booking issues' },
  { id: 'broken-media', label: 'Broken media' },
  { id: 'draft-tours', label: 'Draft tours' },
  { id: 'low-readiness', label: 'Low readiness' },
];

function viewMatchesTask(view: SavedView, task: PendingTaskRow) {
  const value = `${task.category} ${task.title} ${task.status}`.toLowerCase();

  if (view === 'all') return true;
  if (view === 'booking-issues') return value.includes('booking issue');
  if (view === 'broken-media') return value.includes('broken media');
  if (view === 'draft-tours') return value.includes('draft tour');
  if (view === 'low-readiness') return value.includes('low readiness');
  return true;
}

function taskMatchesQuery(task: PendingTaskRow, query: string) {
  if (!query.trim()) return true;
  const value =
    `${task.title} ${task.category} ${task.status} ${task.owner} ${task.context}`.toLowerCase();
  return value.includes(query.trim().toLowerCase());
}

function sortLabel(direction: false | 'asc' | 'desc') {
  if (direction === 'asc') return 'ascending';
  if (direction === 'desc') return 'descending';
  return 'none';
}

function SortableHeader({
  column,
  label,
}: {
  column: Column<PendingTaskRow, unknown>;
  label: string;
}) {
  const sorted = column.getIsSorted();

  return (
    <button
      type="button"
      className="ds-queue-sort-btn"
      onClick={() => column.toggleSorting(sorted === 'asc')}
      aria-label={`Sort by ${label}`}
    >
      <span>{label}</span>
      <ArrowUpDown size={13} aria-hidden="true" />
    </button>
  );
}

export function DashboardPendingTasks({
  tasks,
  maxRows = 25,
}: {
  tasks: PendingTaskRow[];
  maxRows?: number;
}) {
  const [activeView, setActiveView] = useState<SavedView>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'priority', desc: false }]);

  const viewCounts = useMemo(
    () =>
      Object.fromEntries(
        SAVED_VIEWS.map((view) => [
          view.id,
          tasks.filter((task) => viewMatchesTask(view.id, task)).length,
        ])
      ) as Record<SavedView, number>,
    [tasks]
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        (task) => viewMatchesTask(activeView, task) && taskMatchesQuery(task, deferredQuery)
      ),
    [activeView, deferredQuery, tasks]
  );

  const columns = useMemo<ColumnDef<PendingTaskRow>[]>(
    () => [
      {
        accessorKey: 'priority',
        header: ({ column }) => <SortableHeader column={column} label="Priority" />,
        cell: ({ row }) => (
          <span className="ds-queue-priority" data-severity={row.original.severity}>
            P{row.original.priority}
          </span>
        ),
        size: 92,
      },
      {
        accessorKey: 'category',
        header: ({ column }) => <SortableHeader column={column} label="View" />,
        cell: ({ row }) => <span className="ds-queue-category">{row.original.category}</span>,
        size: 172,
      },
      {
        accessorKey: 'title',
        header: ({ column }) => <SortableHeader column={column} label="Task" />,
        cell: ({ row }) => (
          <div className="ds-queue-task">
            <strong>{row.original.title}</strong>
            <span>{row.original.context}</span>
          </div>
        ),
      },
      {
        accessorKey: 'owner',
        header: ({ column }) => <SortableHeader column={column} label="Owner" />,
        cell: ({ row }) => <span className="ds-queue-owner">{row.original.owner}</span>,
        size: 180,
      },
      {
        accessorKey: 'status',
        header: ({ column }) => <SortableHeader column={column} label="State" />,
        cell: ({ row }) => (
          <SeverityBadge severity={row.original.severity}>{row.original.status}</SeverityBadge>
        ),
        size: 190,
      },
      {
        accessorKey: 'ageLabel',
        header: ({ column }) => <SortableHeader column={column} label="Age" />,
        cell: ({ row }) => <span className="ds-queue-age">{row.original.ageLabel}</span>,
        size: 112,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const expanded = expandedTaskId === row.original.id;

          return (
            <div className="ds-queue-actions">
              <button
                type="button"
                className="ds-queue-detail-btn"
                onClick={() => setExpandedTaskId(expanded ? null : row.original.id)}
                aria-expanded={expanded}
                aria-controls={`task-detail-${row.original.id}`}
              >
                {expanded ? (
                  <ChevronDown size={15} aria-hidden="true" />
                ) : (
                  <ChevronRight size={15} aria-hidden="true" />
                )}
                <span>Details</span>
              </button>
              <Link href={row.original.href} className="ds-queue-open-link">
                Open
                <ExternalLink size={13} aria-hidden="true" />
              </Link>
            </div>
          );
        },
        size: 190,
      },
    ],
    [expandedTaskId]
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is the table engine for this queue.
  const table = useReactTable({
    data: filteredTasks,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const visibleRows = rows.slice(0, maxRows);
  const hasFilters = activeView !== 'all' || query.trim().length > 0;

  return (
    <motion.section
      className="ds-pending-tasks"
      aria-label="Pending tasks"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32 }}
    >
      <div className="ds-pending-tasks-header">
        <div>
          <span className="ds-module-kicker">Main operations queue</span>
          <h2>Pending tasks</h2>
          <p className="ds-section-subtle">
            Sort, filter, and open the work that needs an operator next.
          </p>
        </div>
        <div className="ds-pending-tasks-summary" aria-label="Pending task summary">
          <strong>{filteredTasks.length}</strong>
          <span>
            {filteredTasks.length === tasks.length ? 'open tasks' : `of ${tasks.length} open tasks`}
          </span>
        </div>
      </div>

      <div className="ds-queue-toolbar">
        <div className="ds-queue-saved-views" aria-label="Saved queue views">
          {SAVED_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              className="ds-queue-view-chip"
              data-active={activeView === view.id ? 'true' : 'false'}
              onClick={() => setActiveView(view.id)}
              aria-pressed={activeView === view.id}
            >
              <span>{view.label}</span>
              <strong>{viewCounts[view.id]}</strong>
            </button>
          ))}
        </div>

        <label className="ds-queue-search">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Filter pending tasks</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by task, owner, status..."
          />
        </label>

        {hasFilters ? (
          <button
            type="button"
            className="ds-queue-reset-btn"
            onClick={() => {
              setActiveView('all');
              setQuery('');
            }}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            Clear filters
          </button>
        ) : null}
      </div>

      <div className="data-table-wrapper ds-queue-table-shell">
        <table className="data-table ds-pending-table" aria-label="Pending tasks queue">
          <caption className="sr-only">
            Pending tasks queue with saved views, sorting, filtering, and row details.
          </caption>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      style={{ width: header.getSize() }}
                      aria-sort={header.column.getCanSort() ? sortLabel(sorted) : undefined}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {visibleRows.length > 0 ? (
              visibleRows.map((row) => {
                const task = row.original;
                const expanded = expandedTaskId === task.id;

                return (
                  <Fragment key={row.id}>
                    <tr data-severity={task.severity} data-expanded={expanded ? 'true' : 'false'}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                    <AnimatePresence initial={false}>
                      {expanded ? (
                        <motion.tr
                          key={`${row.id}-detail`}
                          id={`task-detail-${task.id}`}
                          className="ds-queue-detail-row"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.18 }}
                        >
                          <td colSpan={row.getVisibleCells().length}>
                            <div className="ds-queue-detail-panel">
                              <div>
                                <span>Context</span>
                                <strong>{task.context}</strong>
                              </div>
                              <div>
                                <span>Owner</span>
                                <strong>{task.owner}</strong>
                              </div>
                              <div>
                                <span>Current state</span>
                                <strong>{task.status}</strong>
                              </div>
                              <Link href={task.href} className="ds-queue-detail-open">
                                Open work item
                                <ExternalLink size={13} aria-hidden="true" />
                              </Link>
                            </div>
                          </td>
                        </motion.tr>
                      ) : null}
                    </AnimatePresence>
                  </Fragment>
                );
              })
            ) : (
              <tr>
                <td colSpan={columns.length}>
                  <div className="ds-queue-empty">
                    <strong>
                      {tasks.length === 0 ? 'Operational queue is clear.' : 'No matching tasks.'}
                    </strong>
                    <span>
                      {tasks.length === 0
                        ? 'Nothing is blocked in the current operating window.'
                        : 'Try another saved view or clear the text filter.'}
                    </span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {rows.length > maxRows ? (
        <p className="ds-queue-limit-note">
          Showing {maxRows} of {rows.length} filtered tasks. Use saved views or search to narrow the
          queue.
        </p>
      ) : null}
    </motion.section>
  );
}
