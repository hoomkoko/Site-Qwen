'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, Inbox, Mail, MailOpen, RefreshCw, Tag, Trash2 } from 'lucide-react';

import { PaginationBar } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AdminErrorState,
  AdminLoadingState,
  AdminPageHeader,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { contactApi, type ApiContactMessage } from '@/lib/api-client';

type InboxTab = 'all' | 'unread';

function formatRelativeDate(value: string) {
  const date = new Date(value);
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function inferTag(message: ApiContactMessage) {
  const text = `${message.subject} ${message.message}`.toLowerCase();

  if (text.includes('partnership') || text.includes('collaboration')) {
    return 'Partnership';
  }

  if (text.includes('complaint') || text.includes('issue') || text.includes('refund')) {
    return 'Complaint';
  }

  if (text.includes('book') || text.includes('tour') || text.includes('price')) {
    return 'Sales';
  }

  return 'Support';
}

export default function MessagesPage() {
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<InboxTab>('all');
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

  const messagesQuery = useQuery({
    queryKey: adminQueryKeys.messages.list(page, tab === 'unread'),
    queryFn: () =>
      contactApi.list({
        page: String(page),
        limit: '20',
        ...(tab === 'unread' ? { unread: 'true' } : {}),
      }),
  });

  const unreadCountQuery = useQuery({
    queryKey: ['admin', 'messages', 'unread-count'],
    queryFn: () => contactApi.list({ unread: 'true', limit: '1', page: '1' }),
  });

  const refreshMessages = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.messages.all }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'messages', 'unread-count'] }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const messages = useMemo(
    () => messagesQuery.data?.messages ?? [],
    [messagesQuery.data?.messages]
  );
  const selectedMessage = useMemo(
    () => messages.find((message) => message.id === selectedMessageId) ?? messages[0] ?? null,
    [messages, selectedMessageId]
  );

  const handleSelectMessage = useCallback(
    async (message: ApiContactMessage) => {
      setSelectedMessageId(message.id);

      if (message.isRead) {
        return;
      }

      try {
        await contactApi.markRead(message.id, true);
        await refreshMessages();
      } catch {
        toast('Failed to update message state.', 'error');
      }
    },
    [refreshMessages]
  );

  const handleMarkRead = useCallback(
    async (message: ApiContactMessage, isRead: boolean) => {
      try {
        await contactApi.markRead(message.id, isRead);
        toast(isRead ? 'Message marked as read.' : 'Message marked as unread.', 'success');
        await refreshMessages();
      } catch {
        toast('Failed to update message state.', 'error');
      }
    },
    [refreshMessages]
  );

  if (messagesQuery.isPending || unreadCountQuery.isPending) {
    return <AdminLoadingState label="Loading customer inbox..." />;
  }

  if (messagesQuery.error || unreadCountQuery.error) {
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

  const unreadCount = unreadCountQuery.data?.pagination?.total ?? 0;

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Customer Inbox"
          description="Handle new inquiries, keep response queues tidy, and move quickly between unread and all conversations."
          meta={
            <>
              <Badge variant="secondary">
                {messagesQuery.data?.pagination?.total ?? 0} messages
              </Badge>
              <Badge variant="outline">{unreadCount} unread</Badge>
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
        />

        <div className="flex flex-wrap gap-2">
          <Button
            variant={tab === 'all' ? 'default' : 'outline'}
            onClick={() => {
              setPage(1);
              setTab('all');
            }}
          >
            <Inbox data-icon="inline-start" />
            All messages
          </Button>
          <Button
            variant={tab === 'unread' ? 'default' : 'outline'}
            onClick={() => {
              setPage(1);
              setTab('unread');
            }}
          >
            <Mail data-icon="inline-start" />
            Unread
          </Button>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <Card>
            <CardHeader>
              <CardTitle>Inbox list</CardTitle>
              <CardDescription>
                Select a message to inspect it in detail and reply from your mail client.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {messages.map((message) => {
                const selected = message.id === selectedMessage?.id;
                return (
                  <button
                    key={message.id}
                    type="button"
                    onClick={() => {
                      void handleSelectMessage(message);
                    }}
                    className={`flex w-full flex-col gap-2 rounded-2xl border px-4 py-4 text-left transition ${
                      selected
                        ? 'border-primary bg-primary/5'
                        : message.isRead
                          ? 'border-slate-200 bg-white'
                          : 'border-sky-200 bg-sky-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{message.name}</p>
                        <p className="truncate text-xs text-slate-500">{message.email}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge variant={message.isRead ? 'outline' : 'secondary'}>
                          {message.isRead ? 'Read' : 'Unread'}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {formatRelativeDate(message.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{inferTag(message)}</Badge>
                      {message.phone ? <Badge variant="outline">Phone attached</Badge> : null}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{message.subject}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-500">{message.message}</p>
                    </div>
                  </button>
                );
              })}

              {messages.length === 0 ? (
                <div className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
                  <Inbox className="size-6 text-slate-400" />
                  <div>
                    <p className="font-medium text-slate-900">
                      {tab === 'unread' ? 'No unread messages.' : 'No messages yet.'}
                    </p>
                    <p className="text-sm text-slate-500">
                      New customer inquiries will appear here as they arrive.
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

          <Card>
            <CardHeader>
              <CardTitle>Conversation detail</CardTitle>
              <CardDescription>
                Inspect the inquiry, copy contact details, or jump into your mail client to respond.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedMessage ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={selectedMessage.isRead ? 'outline' : 'secondary'}>
                      {selectedMessage.isRead ? 'Read' : 'Unread'}
                    </Badge>
                    <Badge variant="outline">
                      <Tag data-icon="inline-start" />
                      {inferTag(selectedMessage)}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {selectedMessage.subject}
                    </h3>
                    <p className="text-sm text-slate-500">
                      From {selectedMessage.name} · {formatRelativeDate(selectedMessage.createdAt)}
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
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        void handleMarkRead(selectedMessage, !selectedMessage.isRead);
                      }}
                    >
                      {selectedMessage.isRead ? (
                        <Mail data-icon="inline-start" />
                      ) : (
                        <MailOpen data-icon="inline-start" />
                      )}
                      {selectedMessage.isRead ? 'Mark unread' : 'Mark read'}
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
                            try {
                              await contactApi.delete(selectedMessage.id);
                              toast('Message deleted.', 'success');
                              setSelectedMessageId(null);
                              await refreshMessages();
                            } catch {
                              toast('Failed to delete message.', 'error');
                            }
                          }
                        )
                      }
                    >
                      <Trash2 data-icon="inline-start" />
                      Delete
                    </Button>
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
      </section>
      {confirmDialog}
    </>
  );
}
