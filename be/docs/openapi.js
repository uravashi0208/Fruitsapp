/**
 * docs/openapi.js
 * Builds the OpenAPI 3.0 document straight from the live Express router stack, so a route can never be
 * undocumented or stale. Hand-written detail (request bodies, schemas, summaries) lives in the
 * tables below; everything else gets a sensible generated summary, tag and security requirement.
 */
const { listRoutes } = require('../scripts/listRoutes');

const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const json = (schema) => ({ required: true, content: { 'application/json': { schema } } });
const ok = (schema, description = 'Success') => ({ description, content: { 'application/json': { schema } } });
const envelope = (data) => ({ type: 'object', properties: { success: { type: 'boolean', example: true }, message: { type: 'string' }, data } });

// ── Schemas ──────────────────────────────────────────────────────────────────
const schemas = {
  Error: { type: 'object', properties: { success: { type: 'boolean', example: false }, message: { type: 'string', example: 'Product not found.' } } },
  Pagination: { type: 'object', properties: { total: { type: 'integer' }, totalPages: { type: 'integer' }, page: { type: 'integer' }, limit: { type: 'integer' } } },
  User: {
    type: 'object',
    properties: { uid: { type: 'string' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, phone: { type: 'string' }, role: { type: 'string', enum: ['user', 'admin', 'editor', 'viewer'] }, status: { type: 'string', enum: ['active', 'banned'] } },
  },
  AuthResult: { type: 'object', properties: { accessToken: { type: 'string' }, refreshToken: { type: 'string' }, user: ref('User') } },
  RegisterRequest: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', minLength: 2, example: 'Asha Patel' }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 6 }, phone: { type: 'string' } } },
  LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } },
  Product: {
    type: 'object',
    properties: { id: { type: 'string' }, name: { type: 'string' }, slug: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, price: { type: 'number' }, originalPrice: { type: 'number', nullable: true }, stock: { type: 'integer' }, sku: { type: 'string' }, status: { type: 'string', enum: ['active', 'inactive', 'draft'] }, isFeatured: { type: 'boolean' }, rating: { type: 'number' }, reviewCount: { type: 'integer' }, tags: { type: 'array', items: { type: 'string' } }, thumbnail: { type: 'string' }, images: { type: 'array', items: { type: 'string' } } },
  },
  ProductInput: { type: 'object', required: ['name', 'price'], properties: { name: { type: 'string' }, price: { type: 'number', minimum: 0 }, stock: { type: 'integer', minimum: 0 }, category: { type: 'string' }, description: { type: 'string' }, status: { type: 'string', enum: ['active', 'inactive', 'draft'] }, isFeatured: { type: 'boolean' } } },
  OrderItem: { type: 'object', required: ['productId'], description: 'Only productId and quantity are trusted; name and price are looked up on the server.', properties: { productId: { type: 'string' }, name: { type: 'string', readOnly: true }, price: { type: 'number', readOnly: true }, quantity: { type: 'integer', minimum: 1 } } },
  OrderRequest: {
    type: 'object', required: ['items', 'billing', 'payment'],
    properties: {
      items: { type: 'array', minItems: 1, items: ref('OrderItem') },
      billing: { type: 'object', required: ['firstName', 'lastName', 'email', 'address', 'city'], properties: { firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string', format: 'email' }, phone: { type: 'string' }, address: { type: 'string' }, city: { type: 'string' }, state: { type: 'string' }, zip: { type: 'string' }, country: { type: 'string', example: 'PL' } } },
      payment: { type: 'object', required: ['method'], properties: { method: { type: 'string', enum: ['card', 'apple_pay', 'google_pay', 'paypal', 'klarna', 'revolut', 'sepa_debit', 'ideal', 'bancontact', 'sofort', 'giropay', 'eps', 'przelewy24', 'blik', 'cod'] }, status: { type: 'string', enum: ['pending', 'paid', 'failed'] } } },
    },
  },
  Order: {
    type: 'object',
    properties: { id: { type: 'string' }, orderNumber: { type: 'string', example: 'ORD-LX3K9-AB12' }, status: { type: 'string', enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] }, subtotal: { type: 'number' }, shipping: { type: 'number' }, tax: { type: 'number' }, total: { type: 'number' }, items: { type: 'array', items: ref('OrderItem') }, paymentMethod: { type: 'string' }, paymentStatus: { type: 'string' }, trackingCode: { type: 'string' } },
  },
};

// ── Hand-written operation detail, keyed "METHOD /openapi/path" ───────────────
const langParam = { name: 'lang', in: 'query', schema: { type: 'string', enum: ['en', 'de', 'pl'] }, description: 'Return database text (names, descriptions…) in this language; falls back to English per field' };
const productQuery = [
  langParam,
  { name: 'category', in: 'query', schema: { type: 'string' } },
  { name: 'search', in: 'query', schema: { type: 'string' } },
  { name: 'featured', in: 'query', schema: { type: 'boolean' } },
  { name: 'minPrice', in: 'query', schema: { type: 'number' } },
  { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
  { name: 'inStock', in: 'query', schema: { type: 'boolean' }, description: 'Hide sold-out products' },
  { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'price_asc', 'price_desc', 'rating', 'name'], default: 'newest' } },
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', default: 50, maximum: 200 }, description: 'Total matches are returned in the X-Total-Count header' },
];
const detail = {
  'GET /health': { summary: 'Health check', responses: { 200: ok({ type: 'object', properties: { status: { type: 'string', example: 'ok' } } }) } },
  'POST /api/auth/register': { summary: 'Register a customer', requestBody: json(ref('RegisterRequest')), responses: { 201: ok(envelope(ref('AuthResult'))), 409: ok(ref('Error'), 'Email already in use'), 422: ok(ref('Error'), 'Validation error') } },
  'POST /api/auth/login': { summary: 'Log in', requestBody: json(ref('LoginRequest')), responses: { 200: ok(envelope(ref('AuthResult'))), 401: ok(ref('Error'), 'Invalid credentials'), 403: ok(ref('Error'), 'Account suspended') } },
  'POST /api/auth/refresh': { summary: 'Exchange a refresh token for a new access token', requestBody: json({ type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } }) },
  'GET /api/auth/me': { summary: 'Current customer profile', responses: { 200: ok(envelope(ref('User'))) } },
  'POST /api/admin/auth/register': { summary: 'Create an admin (first-admin bootstrap, or by a logged-in admin)', requestBody: json(ref('RegisterRequest')) },
  'POST /api/admin/auth/login': { summary: 'Admin log in', requestBody: json(ref('LoginRequest')), responses: { 200: ok(envelope(ref('AuthResult'))) } },
  'GET /api/products': { summary: 'List active products', parameters: productQuery, responses: { 200: ok(envelope({ type: 'array', items: ref('Product') })) } },
  'GET /api/products/{id}': { summary: 'Get a product', responses: { 200: ok(envelope(ref('Product'))), 404: ok(ref('Error'), 'Not found') } },
  'GET /api/products/{productId}/reviews': { summary: 'List a product’s reviews (paginated)' },
  'POST /api/products/{productId}/reviews': { summary: 'Post a review (guest or logged in)', requestBody: json({ type: 'object', required: ['rating'], properties: { rating: { type: 'integer', minimum: 1, maximum: 5 }, comment: { type: 'string' }, guestName: { type: 'string' } } }) },
  'POST /api/admin/products': { summary: 'Create a product (JSON, or multipart with thumbnail + images)', requestBody: json(ref('ProductInput')), responses: { 201: ok(envelope(ref('Product'))), 422: ok(ref('Error'), 'Validation error') } },
  'PUT /api/admin/products/{id}': { summary: 'Update a product', requestBody: json(ref('ProductInput')) },
  'PATCH /api/admin/products/{id}/status': { summary: 'Set product status', requestBody: json({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['active', 'inactive'] } } }) },
  'POST /api/orders': { summary: 'Place an order (guest or logged in)', description: 'Totals are computed on the server: free shipping over 100, otherwise 9.99; 8 % tax. Prices come from the product database, never from the client. Stock is checked and deducted in one transaction (409 if not enough).', requestBody: json(ref('OrderRequest')), responses: { 201: ok(envelope(ref('Order'))), 409: ok(ref('Error'), 'Out of stock / unavailable'), 429: ok(ref('Error'), 'Rate limited'), 422: ok(ref('Error'), 'Validation error') } },
  'GET /api/orders/my': { summary: 'My orders', responses: { 200: ok(envelope({ type: 'array', items: ref('Order') })) } },
  'GET /api/orders/lookup': { summary: 'Look up orders by e-mail', parameters: [{ name: 'email', in: 'query', required: true, schema: { type: 'string', format: 'email' } }] },
  'POST /api/orders/my/{id}/cancel': { summary: 'Cancel my order' },
  'GET /api/admin/orders': { summary: 'List all orders (admin/editor)' },
  'GET /api/admin/orders/sales/daily': { summary: 'Daily revenue series (zero-filled) for charts', parameters: [{ name: 'days', in: 'query', schema: { type: 'integer', default: 30, maximum: 366 } }] },
  'GET /api/admin/orders/export.csv': { summary: 'Download orders as CSV (honours status / paymentStatus / paymentMethod / search filters)', responses: { 200: { description: 'CSV file', content: { 'text/csv': { schema: { type: 'string' } } } } } },
  'GET /health/ready': { summary: 'Readiness probe (checks Firestore)' },
  'PATCH /api/admin/orders/{id}/status': { summary: 'Advance an order through its lifecycle' },
  'POST /api/coupons/apply': { summary: 'Validate a coupon against an order total', requestBody: json({ type: 'object', required: ['code'], properties: { code: { type: 'string', example: 'WELCOME10' }, orderTotal: { type: 'number' } } }) },
  'POST /api/contact': { summary: 'Send a contact-form message', requestBody: json({ type: 'object', required: ['name', 'email', 'message'], properties: { name: { type: 'string' }, email: { type: 'string', format: 'email' }, subject: { type: 'string' }, message: { type: 'string' } } }) },
  'POST /api/newsletter': { summary: 'Subscribe to the newsletter', requestBody: json({ type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } }) },
  'POST /api/stripe/webhook': { summary: 'Stripe webhook (raw body, signature verified)' },
  'POST /api/paypal/webhook': { summary: 'PayPal webhook' },
  'GET /api/tracking/{code}': { summary: 'Public order tracking by tracking code or order number' },
};

const TAGS = { auth: 'Auth', products: 'Products', categories: 'Categories', orders: 'Orders', wishlist: 'Wishlist', addresses: 'Addresses', coupons: 'Coupons', blogs: 'Blog', faqs: 'FAQ', contact: 'Contact', newsletter: 'Newsletter', settings: 'Settings', sliders: 'Sliders', testimonials: 'Testimonials', calendar: 'Calendar', tracking: 'Tracking', stripe: 'Payments', paypal: 'Payments', gpay: 'Payments', reviews: 'Reviews' };
const ADMIN_TAGS = { auth: 'Admin · Auth', dashboard: 'Admin · Dashboard' };

const toOpenApiPath = (p) => (p.replace(/\/+$/, '') || '/').replace(/:([A-Za-z0-9_]+)/g, '{$1}');
const singular = (s) => s.replace(/ies$/, 'y').replace(/s$/, '');
const words = (s) => s.replace(/[-_]/g, ' ');

const classify = (path) => {
  const seg = path.split('/').filter(Boolean); // ['api','admin','products',...]
  const admin = seg[1] === 'admin';
  const resource = (admin ? seg[2] : seg[1]) || 'health';
  const rest = seg.slice(admin ? 3 : 2);
  return { admin, resource, rest };
};

const autoSummary = (method, path) => {
  const { admin, resource, rest } = classify(path);
  const noun = words(resource);
  const last = rest[rest.length - 1];
  const hasId = rest.length && /^\{/.test(rest[0]);
  const prefix = admin ? '' : '';
  if (!rest.length) return `${{ get: 'List', post: 'Create', put: 'Update', patch: 'Update', delete: 'Delete' }[method]} ${noun}${prefix}`;
  if (rest.length === 1 && hasId) return `${{ get: 'Get', put: 'Update', patch: 'Update', delete: 'Delete' }[method]} ${singular(noun)}`;
  return `${method === 'get' ? 'Get' : method === 'post' ? 'Run' : method === 'delete' ? 'Delete' : 'Update'} ${noun} ${words(rest.filter((r) => !/^\{/.test(r)).join(' ')) || last}`.trim();
};

const security = (path, handlers) => {
  const { admin, resource, rest } = classify(path);
  const bearer = [{ bearerAuth: [] }];
  if (path === '/health') return [];
  if (admin && resource === 'auth') return ['register', 'login', 'refresh'].includes(rest[0]) ? [] : bearer;
  if (admin) return bearer;
  if (handlers.includes('authenticate')) return bearer;
  if (['wishlist', 'addresses'].includes(resource)) return bearer;
  if (handlers.includes('optionalAuth')) return [{}, ...bearer];
  return [];
};

const buildSpec = (app) => {
  const paths = {};
  for (const r of listRoutes(app)) {
    const p = toOpenApiPath(r.path);
    const key = `${r.method.toUpperCase()} ${p}`;
    const d = detail[key] || {};
    const { admin, resource } = classify(r.path);
    const params = [...p.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({ name, in: 'path', required: true, schema: { type: 'string' } }));
    const sec = security(r.path, r.handlers);
    paths[p] ||= {};
    paths[p][r.method] = {
      tags: [admin ? (ADMIN_TAGS[resource] || `Admin · ${words(resource)[0].toUpperCase()}${words(resource).slice(1)}`) : (TAGS[resource] || 'General')],
      summary: d.summary || autoSummary(r.method, p),
      ...(d.description && { description: d.description }),
      parameters: [...params, ...(d.parameters || [])],
      ...(d.requestBody && { requestBody: d.requestBody }),
      ...(sec.length && { security: sec }),
      responses: {
        200: { description: 'Success' },
        ...(sec.length && { 401: ok(ref('Error'), 'Missing or invalid token') }),
        ...(admin && { 403: ok(ref('Error'), 'Insufficient role') }),
        ...d.responses,
      },
    };
  }
  return {
    openapi: '3.0.3',
    info: {
      title: 'Vegefoods API',
      version: require('../package.json').version,
      description: 'REST API for the Vegefoods e-commerce store. Every response uses the envelope `{ success, message, data }`; lists add `pagination`.\n\n**Try it:** log in with `POST /api/auth/login` (demo: `demo@vegefoods.dev` / `demo1234`, admin: `admin@vegefoods.dev` / `admin1234`), click **Authorize** and paste the `accessToken`.',
    },
    servers: [{ url: '/', description: 'This server' }],
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }, schemas },
    paths,
  };
};

module.exports = { buildSpec };
