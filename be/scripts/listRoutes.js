/** Walks the Express router stack and returns [{ method, path, auth }] for every route. */
const mountPath = (layer) => {
  if (layer.regexp && layer.regexp.fast_slash) return '';
  const src = layer.regexp.source
    .replace('\\/?(?=\\/|$)', '').replace(/^\^/, '').replace(/\\\//g, '/').replace(/\$$/, '');
  // named params in a mount path (e.g. /products/:productId/reviews) come from layer.keys
  let i = 0;
  return src.replace(/\(\?:\/\(\[\^\/\]\+\?\)\)/g, () => `/:${layer.keys[i++]?.name || 'param'}`);
};

const walk = (stack, prefix = '') => {
  const out = [];
  for (const layer of stack) {
    if (layer.route) {
      const handlers = layer.route.stack.map((s) => s.name);
      for (const method of Object.keys(layer.route.methods))
        out.push({ method, path: prefix + layer.route.path, handlers });
    } else if (layer.name === 'router' && layer.handle.stack) {
      out.push(...walk(layer.handle.stack, prefix + mountPath(layer)));
    }
  }
  return out;
};

const listRoutes = (app) => walk(app._router.stack).filter((r) => r.path.startsWith('/api') || r.path === '/health');
module.exports = { listRoutes };

if (require.main === module) {
  process.env.JWT_SECRET ||= 'x'; process.env.FIREBASE_PROJECT_ID ||= 'x';
  process.env.FIREBASE_CLIENT_EMAIL ||= 'x'; process.env.FIREBASE_PRIVATE_KEY ||= 'x';
  const { createFakeFirestore } = require('../tests/helpers/fakeFirestore');
  const file = require.resolve('../config/firebase');
  require.cache[file] = { id: file, filename: file, loaded: true, exports: createFakeFirestore() };
  const rs = listRoutes(require('../app'));
  for (const r of rs) console.log(r.method.toUpperCase().padEnd(7), r.path, '|', r.handlers.filter((h) => /authenticate|optionalAuth|requireAdmin|requireEditor|authRateLimiter/.test(h)).join(','));
  console.log(rs.length, 'routes');
}
