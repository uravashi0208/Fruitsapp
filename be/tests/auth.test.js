const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake } = require('./helpers/testApp');

const user = { name: 'Asha Patel', email: 'asha@example.com', password: 'secret123' };

test.beforeEach(() => fake.reset());

test('register creates a customer and never leaks the password hash', async () => {
  const res = await request(app).post('/api/auth/register').send(user);
  assert.equal(res.status, 201);
  assert.ok(res.body.data.accessToken);
  assert.equal(res.body.data.user.email, user.email);
  assert.equal(res.body.data.user.role, 'user');
  assert.equal(res.body.data.user.passwordHash, undefined);
});

test('register ignores a client-supplied role (no privilege escalation)', async () => {
  const res = await request(app).post('/api/auth/register').send({ ...user, role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.user.role, 'user');
});

test('register rejects duplicates (409) and bad input (422)', async () => {
  await request(app).post('/api/auth/register').send(user);
  const dup = await request(app).post('/api/auth/register').send(user);
  assert.equal(dup.status, 409);
  const bad = await request(app).post('/api/auth/register').send({ ...user, email: 'nope', password: '1' });
  assert.equal(bad.status, 422);
});

test('login succeeds with the right password and fails with the wrong one', async () => {
  await request(app).post('/api/auth/register').send(user);
  const ok = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.data.refreshToken);
  const bad = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-pass' });
  assert.equal(bad.status, 401);
});

test('GET /api/auth/me needs a token, and returns the profile with one', async () => {
  assert.equal((await request(app).get('/api/auth/me')).status, 401);
  const { body } = await request(app).post('/api/auth/register').send(user);
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.data.accessToken}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.email, user.email);
});

test('a garbage token is rejected with 401', async () => {
  const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.jwt');
  assert.equal(res.status, 401);
});

test('refresh issues a new access token', async () => {
  const { body } = await request(app).post('/api/auth/register').send(user);
  const res = await request(app).post('/api/auth/refresh').send({ refreshToken: body.data.refreshToken });
  assert.equal(res.status, 200);
  assert.ok(res.body.data.accessToken);
});

test('a banned account cannot log in (403)', async () => {
  const { body } = await request(app).post('/api/auth/register').send(user);
  fake.seed('users', body.data.user.uid, { ...fake.dump('users')[body.data.user.uid], status: 'banned' });
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
  assert.equal(res.status, 403);
});
