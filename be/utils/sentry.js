/**
 * utils/sentry.js — error reporting. A no-op unless SENTRY_DSN is set, so local runs,
 * tests and the demo never talk to the network.
 */
const logger = require('./logger');

let Sentry = null;
const dsn = process.env.SENTRY_DSN;
if (dsn && process.env.NODE_ENV !== 'test') {
  try {
    Sentry = require('@sentry/node');
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV,
      release: process.env.GIT_SHA || undefined,
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE) || 0,
      sendDefaultPii: false,
    });
    logger.info('Sentry enabled');
  } catch (err) {
    logger.warn({ err: err.message }, 'Sentry failed to initialise; continuing without it');
    Sentry = null;
  }
}

/** Report unexpected (non-operational / 5xx) errors only. */
const captureException = (err, ctx = {}) => {
  if (!Sentry) return;
  Sentry.withScope((scope) => {
    Object.entries(ctx).forEach(([k, v]) => scope.setExtra(k, v));
    Sentry.captureException(err);
  });
};

module.exports = { captureException, enabled: () => !!Sentry };
