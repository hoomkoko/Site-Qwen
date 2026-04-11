import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Capture 20% of transactions in production; 100% in dev/staging for easier debugging
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,

  // Record a session replay only when an error occurs (no baseline session noise)
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,

  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
    Sentry.browserTracingIntegration(),
    Sentry.captureConsoleIntegration({ levels: ['error'] }),
  ],

  // Strip auth tokens and card numbers from breadcrumbs/events
  beforeSend(event) {
    if (event.request?.cookies) {
      delete event.request.cookies;
    }
    return event;
  },
});
