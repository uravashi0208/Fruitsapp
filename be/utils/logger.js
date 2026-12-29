/**
 * utils/logger.js — structured JSON logging (pino).
 *   LOG_LEVEL=debug|info|warn|error|silent   (silent under NODE_ENV=test)
 *   Pretty output in development when pino-pretty is installed.
 * Secrets never reach the logs: auth headers, cookies and password-ish fields are redacted.
 */
const pino = require('pino');

const level = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info');

let transport;
if (process.env.NODE_ENV === 'development') {
  try { require.resolve('pino-pretty'); transport = { target: 'pino-pretty', options: { colorize: true } }; } catch { /* plain JSON */ }
}

const logger = pino({
  level,
  base: { service: 'vegefoods-api' },
  redact: {
    paths: [
      'req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]',
      '*.password', '*.token', '*.accessToken', '*.refreshToken', '*.cardNumber', '*.cvc',
    ],
    censor: '[redacted]',
  },
  transport,
});

module.exports = logger;
