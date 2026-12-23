const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const SwaggerParser = require('@apidevtools/swagger-parser');
const { app } = require('./helpers/testApp');
const { listRoutes } = require('../scripts/listRoutes');

test('GET /api/docs.json is a valid OpenAPI 3 document', async () => {
  const res = await request(app).get('/api/docs.json');
  assert.equal(res.status, 200);
  const api = await SwaggerParser.validate(JSON.parse(JSON.stringify(res.body)));
  assert.match(api.openapi, /^3\./);
});

test('every Express route is documented', async () => {
  const { body } = await request(app).get('/api/docs.json');
  const missing = listRoutes(app)
    .filter((r) => !body.paths[(r.path.replace(/\/+$/, '') || '/').replace(/:([A-Za-z0-9_]+)/g, '{$1}')]?.[r.method])
    .map((r) => `${r.method} ${r.path}`);
  assert.deepEqual(missing, []);
});

test('Swagger UI is served at /api/docs/', async () => {
  const res = await request(app).get('/api/docs/');
  assert.equal(res.status, 200);
  assert.match(res.text, /swagger-ui/i);
});

test('admin operations declare bearer auth; public ones do not', async () => {
  const { body } = await request(app).get('/api/docs.json');
  assert.ok(body.paths['/api/admin/products'].get.security);
  assert.equal(body.paths['/api/products'].get.security, undefined);
  assert.equal(body.paths['/api/admin/auth/login'].post.security, undefined);
});
