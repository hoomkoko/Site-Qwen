'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  Inbox,
  Mail,
  MailOpen,
  RefreshCw,
  Tag,
  Trash2,
} from 'lucide-react';

import { PaginationBar } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminErrorState,
  AdminFiltersBar,
  AdminListScaffold,
  AdminLoadingState,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, type ApiContactMessage } from '@/lib/api-client';

const CATEGORY_OPTIONS = ['all', 'sales', 'support', 'partnership', 'complaint'] as const;
const QUICK_TAG_OPTIONS = ['vip', 'follow-up', 'refund', 'booking-change'] as const;

function formatRelativeDate(value: string) {
  const date = new Date(value);
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function badgeTone(message: ApiContactMessage) {
  if (message.flagged) {
    return 'border-rose-200 bg-rose-50 text-rose-700';
  }

  if (message.status === 'replied') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }

  if (message.status === 'unread') {
    return 'border-sky-200 bg-sky-50 text-sky-700';
  }

  return 'border-slate-200 bg-slate-100 text-slate-700';
}

const MESSAGE_FILTER_DEFAULTS = {
  tab: 'all',
  category: 'all',
};

export default function MessagesPage() {
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const searchQuery = useAdminSearchQuery();
  const [page, setPage] = useState(1);
  const { filters, setFilters } = useAdminUrlState({ defaults: MESSAGE_FILTER_DEFAULTS });
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const messageParams = useMemo(
    () => ({
      page: String(page),
      limit: '20',
      view: filters.tab,
      ...(filters.category !== 'all' ? { category: filters.category } : {}),
      ...(searchQuery ? { q: searchQuery } : {}),
    }),
    [filters.category, filters.tab, page, searchQuery]
  );

  const messagesQuery = useQuery({
    queryKey: adminQueryKeys.messages.list(messageParams),
    queryFn: () => adminApi.messages(messageParams),
  });

  const refreshMessages = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.messages.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const messages = useMemo(
    () => messagesQuery.data?.messages ?? [],
    [messagesQuery.data?.messages]
  );
  const counts = messagesQuery.data?.counts;
  const selectedMessage = useMemo(
    () => messages.find((message) => message.id === selectedMessageId) ?? messages[0] ?? null,
    [messages, selectedMessageId]
  );

  const patchMessages = useCallback(
    async (ids: string[], payload: Record<string, unknown>, successMessage: string) => {
      try {
        await adminApi.updateMessages({ ids, ...payload });
        toast(successMessage, 'success');
        await refreshMessages();
      } catch {
        toast('Failed to update the selected messages.', 'error');
      }
    },
    [refreshMessages]
  );

  const handleSelectMessage = useCallback(
    async (message: ApiContactMessage) => {
      setSelectedMessageId(message.id);

      if (message.status !== 'unread') {
        return;
      }

      await patchMessages([message.id], { isRead: true }, 'Message marked as read.');
    },
    [patchMessages]
  );

  if (messagesQuery.isPending) {
    return <AdminLoadingState label="Loading customer inbox..." />;
  }

  if (messagesQuery.error) {
    return (
      <AdminErrorState
        title="Contact inbox unavailable"
        message="The customer inquiry inbox could not be loaded."
        onRetry={() => {
          void refreshMessages();
        }}
      />
    );
  }

  return (
    <>
      <AdminListScaffold
        eyebrow="Inbox"
        title="Customer Inbox"
        description="Handle new inquiries, triage flagged conversations, and keep response queues moving from one shared admin inbox."
        meta={
          <>
            <Badge variant="secondary">{counts?.all ?? 0} total messages</Badge>
            <Badge variant="outline">{counts?.unread ?? 0} unread</Badge>
            <Badge variant="outline">{counts?.flagged ?? 0} flagged</Badge>
          </>
        }
        actions={
          <Button
            variant="outline"
            onClick={() => {
              void refreshMessages();
            }}
          >
            <RefreshCw data-icon="inline-start" />
            Refresh
          </Button>
        }
        stats={
          <AdminStatsStrip
            items={[
              {
                label: 'Unread',
                value: counts?.unread ?? 0,
                icon: Mail,
                hint: 'New inquiries still waiting for a first response',
              },
              {
                label: 'Flagged',
                value: counts?.flagged ?? 0,
                icon: AlertTriangle,
                hint: 'Messages that need escalation or extra care',
              },
              {
                label: 'Replied',
                value: counts?.replied ?? 0,
                icon: MailOpen,
                hint: 'Threads already moved through the reply flow',
              },
            ]}
            className="xl:grid-cols-3 2xl:grid-cols-3"
          />
        }
        savedViews={
          <div className="flex flex-wrap gap-2">
            <Button
              variant={filters.tab === 'all' ? 'default' : 'outline'}
              onClick={() => {
                setPage(1);
                setFilters({ tab: 'all' });
              }}
            >
              <Inbox data-icon="inline-start" />
              All
            </Button>
            <Button
              variant={filters.tab === 'unread' ? 'default' : 'outline'}
              onClick={() => {
                setPage(1);
                setFilters({ tab: 'unread' });
              }}
            >
              <Mail data-icon="inline-start" />
              Unread
            </Button>
            <Button
              variant={filters.tab === 'replied' ? 'default' : 'outline'}
              onClick={() => {
                setPage(1);
                setFilters({ tab: 'replied' });
              }}
            >
              <MailOpen data-icon="inline-start" />
              Replied
            </Button>
            <Button
              variant={filters.tab === 'flagged' ? 'default' : 'outline'}
              onClick={() => {
                setPage(1);
                setFilters({ tab: 'flagged' });
              }}
            >
              <AlertTriangle data-icon="inline-start" />
              Flagged
            </Button>
          </div>
        }
        filters={
          <AdminFiltersBar>
            <Select
              value={filters.category}
              onValueChange={(value) => {
                setPage(1);
                setFilters({ category: value });
              }}
            >
              <SelectTrigger className="w-[12rem]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="sales">Sales</SelectItem>
                  <SelectItem value="support">Support</SelectItem>
                  <SelectItem value="partnership">Partnership</SelectItem>
                  <SelectItem value="complaint">Complaint</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </AdminFiltersBar>
        }
        bulkActions={
          <AdminBulkActionsBar
            count={selectedIds.length}
            label={`${selectedIds.length} message${selectedIds.length === 1 ? '' : 's'} selected`}
            onClear={() => setSelectedIds([])}
            actions={
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void patchMessages(
                      selectedIds,
                      { isRead: true },
                      'Selected messages marked as read.'
                    );
                  }}
                >
                  Mark read
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void patchMessages(
                      selectedIds,
                      { isRead: false },
                      'Selected messages marked as unread.'
                    );
                  }}
                >
                  Mark unread
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void patchMessages(
                      selectedIds,
                      { flagged: true },
                      'Selected messages flagged.'
                    );
                  }}
                >
                  Flag
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void patchMessages(
                      selectedIds,
                      { replied: true },
                      'Selected messages marked as replied.'
                    );
                  }}
                >
                  Mark replied
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() =>
                    askConfirm(
                      'Delete messages',
                      `Delete ${selectedIds.length} selected message${selectedIds.length === 1 ? '' : 's'}?`,
                      async () => {
                        await patchMessages(
                          selectedIds,
                          { delete: true },
                          'Selected messages deleted.'
                        );
                        setSelectedIds([]);
                      }
                    )
                  }
                >
                  Delete
                </Button>
              </>
            }
          />
        }
        table={
          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <Card className="admin-panel-card">
              <CardHeader>
                <CardTitle>Inbox list</CardTitle>
                <CardDescription>
                  Select a conversation to inspect it, label it, or move it through the inbox
                  states.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {messages.map((message) => {
                  const selected = message.id === selectedMessage?.id;

                  return (
                    <div
                      key={message.id}
                      className={`rounded-2xl border px-4 py-4 transition ${
                        selected
                          ? 'border-primary bg-primary/5'
                          : message.status === 'unread'
                            ? 'border-sky-200 bg-sky-50/60'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={selectedIds.includes(message.id)}
                          onCheckedChange={(value) => {
                            setSelectedIds((current) =>
                              value
                                ? Array.from(new Set([...current, message.id]))
                                : current.filter((id) => id !== message.id)
                            );
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void handleSelectMessage(message);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {message.name}
                              </p>
                              <p className="truncate text-xs text-slate-500">{message.email}</p>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <Badge className={badgeTone(message)} variant="outline">
                                {message.status || (message.isRead ? 'read' : 'unread')}
                              </Badge>
                              <span className="text-xs text-slate-500">
                                {formatRelativeDate(message.createdAt)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge variant="outline">
                              <Tag data-icon="inline-start" />
                              {message.category || 'support'}
                            </Badge>
                            {message.source ? (
                              <Badge variant="outline">{message.source}</Badge>
                            ) : null}
                            {message.phone ? <Badge variant="outline">Phone attached</Badge> : null}
                          </div>

                          <div className="mt-3">
                            <p className="text-sm font-medium text-slate-800">{message.subject}</p>
                            <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                              {message.message}
                            </p>
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {messages.length === 0 ? (
                  <div className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
                    <Inbox className="size-6 text-slate-400" />
                    <div>
                      <p className="font-medium text-slate-900">No messages in this view.</p>
                      <p className="text-sm text-slate-500">
                        Adjust the inbox state or category filters to widen the queue.
                      </p>
                    </div>
                  </div>
                ) : null}

                <PaginationBar
                  page={page}
                  total={messagesQuery.data?.pagination?.total ?? 0}
                  perPage={20}
                  onPageChange={setPage}
                />
              </CardContent>
            </Card>

            <Card className="admin-panel-card">
              <CardHeader>
                <CardTitle>Conversation detail</CardTitle>
                <CardDescription>
                  Inspect the inquiry, update its admin state, and jump into your mail client when
                  needed.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedMessage ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={badgeTone(selectedMessage)} variant="outline">
                        {selectedMessage.status || (selectedMessage.isRead ? 'read' : 'unread')}
                      </Badge>
                      <Badge variant="outline">
                        <Tag data-icon="inline-start" />
                        {selectedMessage.category || 'support'}
                      </Badge>
                      {selectedMessage.source ? (
                        <Badge variant="outline">{selectedMessage.source}</Badge>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold text-slate-900">
                        {selectedMessage.subject}
                      </h3>
                      <p className="text-sm text-slate-500">
                        From {selectedMessage.name} -{' '}
                        {formatRelativeDate(selectedMessage.createdAt)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-700">
                      <p className="whitespace-pre-wrap">{selectedMessage.message}</p>
                    </div>

                    <div className="grid gap-3 rounded-2xl border border-slate-200 p-4 text-sm">
                      <div>
                        <p className="text-xs tracking-wide text-slate-500 uppercase">Email</p>
                        <p className="font-medium text-slate-900">{selectedMessage.email}</p>
                      </div>
                      <div>
                        <p className="text-xs tracking-wide text-slate-500 uppercase">Phone</p>
                        <p className="font-medium text-slate-900">
                          {selectedMessage.phone || 'Not provided'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs tracking-wide text-slate-500 uppercase">
                          Assigned to
                        </p>
                        <p className="font-medium text-slate-900">
                          {selectedMessage.assignedTo || 'Unassigned'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          void patchMessages(
                            [selectedMessage.id],
                            { isRead: selectedMessage.status === 'unread' },
                            selectedMessage.status === 'unread'
                              ? 'Message marked as read.'
                              : 'Message marked as unread.'
                          );
                        }}
                      >
                        {selectedMessage.status === 'unread' ? (
                          <MailOpen data-icon="inline-start" />
                        ) : (
                          <Mail data-icon="inline-start" />
                        )}
                        {selectedMessage.status === 'unread' ? 'Mark read' : 'Mark unread'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          void patchMessages(
                            [selectedMessage.id],
                            { flagged: !selectedMessage.flagged },
                            selectedMessage.flagged ? 'Message unflagged.' : 'Message flagged.'
                          );
                        }}
                      >
                        <AlertTriangle data-icon="inline-start" />
                        {selectedMessage.flagged ? 'Unflag' : 'Flag'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          void patchMessages(
                            [selectedMessage.id],
                            { replied: true, isRead: true },
                            'Message marked as replied.'
                          );
                        }}
                      >
                        <MailOpen data-icon="inline-start" />
                        Mark replied
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const nextOwner = window.prompt(
                            'Assign this message to',
                            selectedMessage.assignedTo || ''
                          );

                          if (nextOwner === null) {
                            return;
                          }

                          void patchMessages(
                            [selectedMessage.id],
                            { assignedTo: nextOwner.trim() },
                            nextOwner.trim()
                              ? 'Message owner updated.'
                              : 'Message assignment cleared.'
                          );
                        }}
                      >
                        Assign owner
                      </Button>
                      <Button
                        variant="outline"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(selectedMessage.email);
                            toast('Email copied to clipboard.', 'success');
                          } catch {
                            toast('Failed to copy email.', 'error');
                          }
                        }}
                      >
                        <Copy data-icon="inline-start" />
                        Copy email
                      </Button>
                      <Button variant="outline" asChild>
                        <a
                          href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(`Re: ${selectedMessage.subject}`)}`}
                        >
                          <ExternalLink data-icon="inline-start" />
                          Open mail client
                        </a>
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() =>
                          askConfirm(
                            'Delete message',
                            `Delete the message from ${selectedMessage.name}?`,
                            async () => {
                              await patchMessages(
                                [selectedMessage.id],
                                { delete: true },
                                'Message deleted.'
                              );
                              setSelectedMessageId(null);
                            }
                          )
                        }
                      >
                        <Trash2 data-icon="inline-start" />
                        Delete
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {CATEGORY_OPTIONS.filter((category) => category !== 'all').map((category) => (
                        <Button
                          key={category}
                          size="sm"
                          variant={selectedMessage.category === category ? 'default' : 'outline'}
                          onClick={() => {
                            void patchMessages(
                              [selectedMessage.id],
                              { category },
                              'Message category updated.'
                            );
                          }}
                        >
                          {category}
                        </Button>
                      ))}
                    </div>

                    <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                      <div>
                        <p className="text-xs tracking-wide text-slate-500 uppercase">Labels</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {(selectedMessage.tags ?? []).map((tag) => (
                            <Badge key={tag} variant="outline">
                              {tag}
                            </Badge>
                          ))}
                          {(selectedMessage.tags ?? []).length === 0 ? (
                            <span className="text-sm text-slate-500">No labels yet.</span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {QUICK_TAG_OPTIONS.map((tag) => {
                          const nextTags = selectedMessage.tags?.includes(tag)
                            ? (selectedMessage.tags ?? []).filter(
                                (currentTag) => currentTag !== tag
                              )
                            : [...(selectedMessage.tags ?? []), tag];

                          return (
                            <Button
                              key={tag}
                              size="sm"
                              variant={selectedMessage.tags?.includes(tag) ? 'default' : 'outline'}
                              onClick={() => {
                                void patchMessages(
                                  [selectedMessage.id],
                                  { tags: nextTags },
                                  'Message labels updated.'
                                );
                              }}
                            >
                              {tag}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[20rem] items-center justify-center text-center text-sm text-slate-500">
                    Select a message from the inbox list to inspect it.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        }
      />
      {confirmDialog}
    </>
  );
}
