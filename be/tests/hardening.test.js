const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake, bearer } = require('./helpers/testApp');
const { codeAt } = require('../utils/totp');

const password = 'Str0ngPassword!';
const login = (otp) => request(app).post('/api/admin/auth/login').send({ email: 'boss@x.co', password, otp });
const code = (secret) => codeAt(secret, Math.floor(Date.now() / 30000));

test('admin hardening: cookie, revocation, 2FA, lockout, strong password', async () => {
  const weak = await request(app).post('/api/admin/auth/register').set(bearer('admin')).send({ name: 'Weak', email: 'w@x.co', password: 'abc12345' });
  assert.equal(weak.status, 422);
  await request(app).post('/api/admin/auth/register').set(bearer('admin')).send({ name: 'Boss', email: 'boss@x.co', password, role: 'admin' });

  const first = await login();
  assert.equal(first.status, 200);
  assert.equal(first.body.data.refreshToken, undefined);
  const cookie = first.headers['set-cookie'][0];
  assert.match(cookie, /HttpOnly/);
  const auth = { Authorization: `Bearer ${first.body.data.accessToken}` };
  const refresh = () => request(app).post('/api/admin/auth/refresh').set('Cookie', cookie.split(';')[0]);
  assert.equal((await refresh()).status, 403); // no CSRF header
  assert.equal((await refresh().set('X-Requested-With', 'vf')).status, 200);

  const setup = await request(app).post('/api/admin/auth/2fa/setup').set(auth).send({ password });
  const { secret } = setup.body.data;
  assert.equal((await request(app).post('/api/admin/auth/2fa/enable').set(auth).send({ otp: code(secret) })).status, 200);
  assert.equal((await login()).status, 401);

  await request(app).post('/api/admin/auth/logout').set(auth);
  assert.equal((await request(app).get('/api/admin/auth/me').set(auth)).status, 401);
  assert.equal((await refresh().set('X-Requested-With', 'vf')).status, 401);

  for (let i = 0; i < 5; i++) await login('000000');
  assert.equal((await login()).status, 429);
  assert.ok(Object.keys(fake.dump('audit_logs') || {}).length > 0);
});
