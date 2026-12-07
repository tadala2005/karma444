import * as Sentry from '@sentry/nextjs';
Sentry.init({dsn:process.env.SENTRY_DSN,enabled:!!process.env.SENTRY_DSN,sendDefaultPii:false,tracesSampleRate:0,beforeSend(event){delete event.request;delete event.user;delete event.breadcrumbs;delete event.extra;delete event.message;for(const item of event.exception?.values||[]){item.value="Application error";}return event;}});
