'use client';

import { useMemo } from 'react';
import { type ColumnDef } from '@tanstack/react-table';

import { PaginationBar } from './AdminScreenUtils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminDataTable,
  AdminEmptyState,
  AdminFiltersBar,
  AdminPageHeader,
} from '@/features/admin/shared/components';

interface AuditLog {
  id: string;
  action: string;
  entityType?: string;
  entityId?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  targetType?: string;
  targetId?: string;
  ipAddress?: string;
  details?: string;
  createdAt?: string;
}

interface AuditScreenProps {
  auditLogs: AuditLog[];
  auditPage: number;
  auditTotal: number;
  setAuditPage: (p: number) => void;
  auditActionFilter: string;
  setAuditActionFilter: (v: string) => void;
  auditTypeFilter: string;
  setAuditTypeFilter: (v: string) => void;
}

const ALL_FILTER = 'ALL';
const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'];
const TARGET_OPTIONS = ['USER', 'TOUR', 'BOOKING', 'REVIEW', 'POST', 'SETTING'];

function toneForAction(action: string) {
  switch (action) {
    case 'CREATE':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'UPDATE':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'DELETE':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'LOGIN':
      return 'border-violet-200 bg-violet-50 text-violet-700';
    case 'LOGOUT':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

export default function AuditScreen({
  auditLogs,
  auditPage,
  auditTotal,
  setAuditPage,
  auditActionFilter,
  setAuditActionFilter,
  auditTypeFilter,
  setAuditTypeFilter,
}: AuditScreenProps) {
  const columns = useMemo<ColumnDef<AuditLog>[]>(
    () => [
      {
        header: 'When',
        accessorKey: 'createdAt',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-900">
              {row.original.createdAt ? new Date(row.original.createdAt).toLocaleDateString() : '-'}
            </span>
            <span className="text-xs text-slate-500">
              {row.original.createdAt ? new Date(row.original.createdAt).toLocaleTimeString() : '-'}
            </span>
          </div>
        ),
      },
      {
        header: 'Admin',
        accessorKey: 'userName',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-slate-900">{row.original.userName || 'System'}</span>
            <span className="text-xs text-slate-500">{row.original.userEmail || '-'}</span>
          </div>
        ),
      },
      {
        header: 'Action',
        accessorKey: 'action',
        cell: ({ row }) => (
          <Badge className={toneForAction(row.original.action)} variant="outline">
            {row.original.action}
          </Badge>
        ),
      },
      {
        header: 'Target',
        accessorKey: 'targetType',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <Badge variant="outline">{row.original.targetType || 'Unknown'}</Badge>
            <span className="text-xs text-slate-500">
              {row.original.targetId ? `#${String(row.original.targetId).slice(-8)}` : '-'}
            </span>
          </div>
        ),
      },
      {
        header: 'IP address',
        accessorKey: 'ipAddress',
        cell: ({ row }) => <span className="text-slate-600">{row.original.ipAddress || '-'}</span>,
      },
      {
        header: 'Details',
        accessorKey: 'details',
        cell: ({ row }) => (
          <p className="max-w-[320px] text-sm text-slate-600">
            {row.original.details ? row.original.details.slice(0, 120) : '-'}
          </p>
        ),
      },
    ],
    []
  );

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader
        title="Audit Logs"
        description="Track administrative actions, sign-ins, and content changes from one consistent operations view."
        meta={
          <>
            <Badge variant="secondary">{auditTotal} total events</Badge>
            <Badge variant="outline">{auditLogs.length} in current view</Badge>
          </>
        }
      />

      <AdminFiltersBar>
        <div className="w-full sm:w-[220px]">
          <Select
            value={auditActionFilter || ALL_FILTER}
            onValueChange={(value) => setAuditActionFilter(value === ALL_FILTER ? '' : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by action" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL_FILTER}>All actions</SelectItem>
                {ACTION_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-[220px]">
          <Select
            value={auditTypeFilter || ALL_FILTER}
            onValueChange={(value) => setAuditTypeFilter(value === ALL_FILTER ? '' : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by target" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL_FILTER}>All targets</SelectItem>
                {TARGET_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </AdminFiltersBar>

      {auditLogs.length === 0 ? (
        <AdminEmptyState
          title="No audit events match this view"
          description="Try widening the action or target filters to bring the system history back into view."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <AdminDataTable columns={columns} data={auditLogs} />
            <PaginationBar
              page={auditPage}
              total={auditTotal}
              perPage={50}
              onPageChange={setAuditPage}
            />
          </CardContent>
        </Card>
      )}
    </section>
  );
}
