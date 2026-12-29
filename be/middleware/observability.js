/**
 * middleware/observability.js
 *   • request-scoped structured logs with a request id (echoed as X-Request-Id)
 *   • lightweight in-process metrics for /health
 */
const crypto = require('crypto');
const pinoHttp = require('pino-http');
const logger = require('../utils/logger');

const startedAt = Date.now();
const WINDOW = 500; // latency samples kept for percentile maths
const stats = { total: 0, inFlight: 0, byClass: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 }, latencies: [] };

const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const id = req.headers['x-request-id'] || crypto.randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  autoLogging: { ignore: (req) => req.url === '/health' || req.url.startsWith('/health/') },
  customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});

const metrics = (req, res, next) => {
  const t0 = process.hrtime.bigint();
  stats.inFlight++;
  res.on('finish', () => {
    stats.inFlight--;
    stats.total++;
    const cls = `${Math.floor(res.statusCode / 100)}xx`;
    if (stats.byClass[cls] !== undefined) stats.byClass[cls]++;
    stats.latencies.push(Number(process.hrtime.bigint() - t0) / 1e6);
    if (stats.latencies.length > WINDOW) stats.latencies.shift();
  });
  next();
};

const percentile = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);

const snapshot = () => {
  const sorted = [...stats.latencies].sort((a, b) => a - b);
  const mem = process.memoryUsage();
  const round = (n) => Math.round(n * 100) / 100;
  return {
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    requests: { total: stats.total, inFlight: stats.inFlight, ...stats.byClass },
    latencyMs: { samples: sorted.length, p50: round(percentile(sorted, 0.5)), p95: round(percentile(sorted, 0.95)), max: round(sorted[sorted.length - 1] || 0) },
    memoryMb: { rss: round(mem.rss / 1048576), heapUsed: round(mem.heapUsed / 1048576) },
    node: process.version,
  };
};

module.exports = { requestLogger, metrics, snapshot };
