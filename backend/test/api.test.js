import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { seedEvents } from '../src/data/seed-events.js';
import { Event } from '../src/models/event-model.js';
import { User } from '../src/models/user-model.js';

let server;
let base;
let owner;
let ownerToken;
before(async () => {
  process.env.CORS_ORIGIN = 'http://localhost:5173';
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.JWT_EXPIRES_IN = '1h';
  await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017', {
    // Atlas shared clusters limit database names to 38 bytes.
    dbName: `kampus_api_test_${randomBytes(8).toString('hex')}`,
    serverSelectionTimeoutMS: 5000,
  });
  await User.init();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
  const credentials = { name: 'Etkinlik Sahibi', email: 'owner@example.com', password: 'parola123' };
  const registered = await request('/auth/register', credentials);
  assert.equal(registered.status, 201);
  owner = registered.body;
  const loggedIn = await request('/auth/login', credentials);
  assert.equal(loggedIn.status, 200);
  ownerToken = loggedIn.body.token;
  await Event.insertMany(seedEvents.map((event) => ({ ...event, owner: owner._id })));
});
after(async () => {
  try {
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  } finally {
    await mongoose.disconnect();
  }
});

async function request(path, body, method = body === undefined ? 'GET' : 'POST', authorization) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authorization !== undefined) headers.Authorization = authorization;
  const response = await fetch(base + path, {
    method, headers, body: JSON.stringify(body),
  });
  if (response.status === 204) return { status: 204, body: await response.text() };
  assert.match(response.headers.get('content-type'), /application\/json/);
  return { status: response.status, body: await response.json() };
}

function ownerRequest(path, body, method = 'POST') {
  return request(path, body, method, `Bearer ${ownerToken}`);
}

test('health includes correct student and current ISO time', async () => {
  const { status, body } = await request('/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.student, '2321032070');
  assert.equal(new Date(body.time).toISOString(), body.time);
  assert.ok(Math.abs(Date.now() - Date.parse(body.time)) < 5000);
});

test('initial list has six original MongoDB documents sorted by date', async () => {
  const { status, body } = await request('/events');
  assert.equal(status, 200);
  assert.equal(body.length, 6);
  body.forEach(({ _id, createdAt, updatedAt, __v, owner: eventOwner, ...event }, index) => {
    assert.match(_id, /^[a-f0-9]{24}$/);
    assert.equal(eventOwner, owner._id);
    assert.equal(new Date(createdAt).toISOString(), createdAt);
    assert.equal(new Date(updatedAt).toISOString(), updatedAt);
    assert.deepEqual(event, seedEvents[index]);
  });
});

test('detail resolves a real ObjectId and rejects missing and invalid IDs', async () => {
  const { body: events } = await request('/events');
  const event = events[1];
  const detail = await request('/events/' + event._id);
  assert.equal(detail.status, 200);
  assert.deepEqual(detail.body, event);
  for (const id of ['yok', 'event-2', new mongoose.Types.ObjectId()]) {
    assert.deepEqual(await request('/events/' + id), { status: 404, body: { error: { message: 'Event not found' } } });
  }
});

test('category query filters events', async () => {
  const result = await request('/events?category=' + encodeURIComponent('Atölye'));
  assert.equal(result.status, 200);
  assert.equal(result.body.length, 2);
  assert.ok(result.body.every((event) => event.category === 'Atölye'));
  assert.deepEqual((await request('/events?category=unknown')).body, []);
});

test('POST creates a retrievable event, trims text and generates its own metadata', async () => {
  const payload = { title: 'Git Atölyesi', category: 'Atölye', date: '19-11-2026', capacity: 30, time: '14:00', location: 'Bilgisayar Laboratuvarı 1', description: 'Git ve GitHub ile ilk adımlar.' };
  const clientId = new mongoose.Types.ObjectId().toString();
  const created = await ownerRequest('/events', { ...payload, _id: clientId, owner: clientId, title: ' Git Atölyesi ', createdAt: '2000-01-01' });
  assert.equal(created.status, 201);
  const { _id, createdAt, updatedAt, __v, owner: eventOwner, ...event } = created.body;
  assert.match(_id, /^[a-f0-9]{24}$/);
  assert.notEqual(_id, clientId);
  assert.notEqual(createdAt, '2000-01-01T00:00:00.000Z');
  assert.equal(new Date(createdAt).toISOString(), createdAt);
  assert.equal(updatedAt, createdAt);
  assert.equal(eventOwner, owner._id);
  assert.deepEqual(event, payload);
  assert.deepEqual((await request('/events/' + _id)).body, created.body);
  const { body: events } = await request('/events');
  assert.equal(events.length, 7);
  assert.equal(events[0]._id, _id);
});

test('schema errors return 400 without insertion and health remains available', async () => {
  const count = (await request('/events')).body.length;
  const valid = { title: 'Etkinlik', category: 'Atölye', date: '01-12-2026' };
  const invalidPayloads = [
    { title: 'Eksik' }, {}, [valid, valid], { ...valid, title: ' ' }, { ...valid, title: 123 },
    { ...valid, title: 'X' }, { ...valid, title: 'a'.repeat(101) }, { ...valid, category: 'Parti' },
    { ...valid, capacity: -1 }, { ...valid, description: 'a'.repeat(501) },
  ];
  for (const payload of invalidPayloads) {
    const { status, body } = await ownerRequest('/events', payload);
    assert.equal(status, 400);
    assert.match(body.error.message, /Event validation failed/);
  }
  assert.equal((await request('/events')).body.length, count);
  assert.equal((await request('/health')).status, 200);
});

test('optional fields default correctly and rapid creation never duplicates IDs', async () => {
  const results = await Promise.all(Array.from({ length: 10 }, () => ownerRequest('/events', { title: 'Yeni', category: 'Seminer', date: '01-12-2026' })));
  assert.equal(new Set(results.map((result) => result.body._id)).size, 10);
  for (const { status, body } of results) {
    assert.equal(status, 201);
    assert.equal(body.capacity, 0);
    for (const key of ['time', 'location', 'description']) assert.equal(body[key], '');
  }
});

test('unknown routes and malformed JSON keep consistent JSON errors', async () => {
  assert.deepEqual(await request('/missing'), { status: 404, body: { error: { message: 'Route not found' } } });
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` };
  const response = await fetch(base + '/events', { method: 'POST', headers, body: '{' });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: { message: 'Invalid JSON body' } });
  const empty = await fetch(base + '/events', { method: 'POST', headers });
  assert.equal(empty.status, 400);
});

test('CORS permits frontend requests and preflight', async () => {
  const response = await fetch(base + '/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(response.headers.get('access-control-allow-origin'), process.env.CORS_ORIGIN);
  const preflight = await fetch(base + '/events', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get('access-control-allow-methods'), /POST/);
  assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/);
});

test('CORS rejects other origins and is closed when unconfigured', async () => {
  for (const Origin of ['https://untrusted.example', 'http://localhost:5174', 'http://127.0.0.1:5173']) {
    const response = await fetch(base + '/health', { headers: { Origin } });
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
  const configured = process.env.CORS_ORIGIN;
  delete process.env.CORS_ORIGIN;
  try {
    const response = await fetch(base + '/health', { headers: { Origin: configured } });
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  } finally { process.env.CORS_ORIGIN = configured; }
});

test('PATCH trims the title in both the response and the stored event', async () => {
  const created = await ownerRequest('/events', {
    title: 'İlk Başlık', category: 'Seminer', date: '01-12-2026',
  });
  assert.equal(created.status, 201);
  const path = '/events/' + created.body._id;

  const updated = await ownerRequest(path, { title: '  Yeni Başlık  ' }, 'PATCH');
  assert.equal(updated.status, 200);
  assert.equal(updated.body.title, 'Yeni Başlık');

  const saved = await request(path);
  assert.equal(saved.status, 200);
  assert.equal(saved.body.title, 'Yeni Başlık');
});

test('registration exposes only the public user and stores a bcrypt hash', async () => {
  const credentials = { name: '  Yeni Kullanıcı ', email: '  Yeni@Example.com ', password: 'deneme123' };
  const first = await request('/auth/register', credentials);
  assert.equal(first.status, 201);
  assert.deepEqual(first.body, { _id: first.body._id, name: 'Yeni Kullanıcı', email: 'yeni@example.com' });
  const stored = await User.collection.findOne({ _id: new mongoose.Types.ObjectId(first.body._id) });
  assert.match(stored.passwordHash, /^\$2[aby]\$10\$/);
  assert.equal(await bcrypt.compare(credentials.password, stored.passwordHash), true);
  assert.equal(Object.hasOwn(stored, 'password'), false);
  assert.ok(stored.createdAt instanceof Date && stored.updatedAt instanceof Date);
  assert.equal((await request('/auth/register', { ...credentials, email: 'yeni@example.com' })).status, 409);
  for (const invalid of [
    { email: credentials.email, password: credentials.password },
    { name: credentials.name, password: credentials.password },
    { name: credentials.name, email: credentials.email },
    { ...credentials, password: '12345' },
    { ...credentials, password: 'ş'.repeat(37) },
  ]) {
    const result = await request('/auth/register', invalid);
    assert.equal(result.status, 400);
    assert.equal(typeof result.body.error.message, 'string');
  }

  const concurrent = { ...credentials, email: 'race@example.com' };
  const results = await Promise.all([
    request('/auth/register', concurrent),
    request('/auth/register', { ...concurrent, email: ' RACE@example.com ' }),
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
});

test('login returns a signed expiring JWT and a public user; credential errors agree', async () => {
  const login = await request('/auth/login', { email: ' OWNER@example.com ', password: 'parola123' });
  assert.equal(login.status, 200);
  assert.deepEqual(login.body, { token: login.body.token, user: owner });
  const claims = jwt.verify(login.body.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  assert.deepEqual(claims, { sub: owner._id, iat: claims.iat, exp: claims.iat + 3600 });

  const wrong = await request('/auth/login', { email: owner.email, password: 'hatali123' });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong, await request('/auth/login', { email: 'missing@example.com', password: 'hatali123' }));
});

test('/auth/me requires a valid Bearer token for an existing user', async () => {
  assert.deepEqual(await ownerRequest('/auth/me', undefined, 'GET'), { status: 200, body: owner });

  const foreign = jwt.sign({ sub: owner._id }, randomBytes(32).toString('hex'), { expiresIn: '1h' });
  const expired = jwt.sign({ sub: owner._id }, process.env.JWT_SECRET, { expiresIn: -1 });
  const unknown = jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const [header, payload, signature] = ownerToken.split('.');
  const modified = `${header}.${payload}.${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
  for (const authorization of [undefined, ownerToken, 'Bearer invalid', ...[modified, foreign, expired, unknown].map((token) => `Bearer ${token}`)]) {
    assert.deepEqual(await request('/auth/me', undefined, 'GET', authorization), {
      status: 401, body: { error: { message: 'Unauthorized' } },
    });
  }
});

test('event writes require auth and existing events can only be changed by their owner', async () => {
  const data = { title: 'Sahiplik Testi', category: 'Seminer', date: '03-12-2026' };
  const other = { name: 'Diğer Kullanıcı', email: 'other@example.com', password: 'parola456' };
  const otherRegistration = await request('/auth/register', other);
  assert.equal(otherRegistration.status, 201);
  const otherLogin = await request('/auth/login', other);
  assert.equal(otherLogin.status, 200);
  const otherAuth = `Bearer ${otherLogin.body.token}`;

  assert.equal((await request('/events', data)).status, 401);
  const created = await ownerRequest('/events', { ...data, owner: otherRegistration.body._id });
  assert.equal(created.status, 201);
  assert.equal(created.body.owner, owner._id);
  const path = `/events/${created.body._id}`;

  assert.equal((await request(path, {}, 'PATCH')).status, 401);
  assert.equal((await request(path, undefined, 'DELETE')).status, 401);
  assert.equal((await request(path, { capacity: 3 }, 'PATCH', otherAuth)).status, 403);
  assert.equal((await request(path, undefined, 'DELETE', otherAuth)).status, 403);
  assert.equal((await ownerRequest(path, { owner: otherRegistration.body._id }, 'PATCH')).status, 400);
  assert.deepEqual((await request(path)).body, created.body);

  const updated = await ownerRequest(path, { capacity: 12 }, 'PATCH');
  assert.equal(updated.status, 200);
  assert.equal(updated.body.capacity, 12);
  assert.equal(updated.body.owner, owner._id);
  assert.deepEqual(await ownerRequest(path, undefined, 'DELETE'), { status: 204, body: '' });
  assert.equal((await ownerRequest(path, { capacity: 3 }, 'PATCH')).status, 404);
  assert.equal((await ownerRequest(path, undefined, 'DELETE')).status, 404);
});

test('events created before Sprint 10 remain publicly readable and cannot be claimed', async () => {
  const legacy = { title: 'Önceki Sprint Etkinliği', category: 'Seminer', date: new Date('2026-12-03') };
  const { insertedId } = await Event.collection.insertOne(legacy);
  const path = `/events/${insertedId}`;

  const detail = await request(path);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.title, legacy.title);
  assert.equal((await ownerRequest(path, { owner: owner._id }, 'PATCH')).status, 403);
  assert.equal((await ownerRequest(path, undefined, 'DELETE')).status, 403);
  assert.deepEqual((await request(path)).body, detail.body);
});
