import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,

  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  enabled: !!process.env.SENTRY_DSN,

  integrations: [Sentry.prismaIntegration()],

  // Tag every server-side event with the deployment environment
  initialScope: {
    tags: { runtime: 'server' },
  },

  beforeSend(event, hint) {
    // Don't send 4xx client errors as Sentry issues (these are expected)
    const err = hint.originalException as { status?: number } | null;
    if (err && typeof err === 'object' && err.status && err.status < 500) {
      return null;
    }
    return event;
  },
});
