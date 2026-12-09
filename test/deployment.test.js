import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import { User } from '../backend/src/models/user-model.js';
import { Event } from '../backend/src/models/event-model.js';

let connect;
let init;
mock.module(new URL('../backend/src/config/database.js', import.meta.url).href, {
  namedExports: { connectDatabase: () => connect() },
});
mock.method(User, 'init', () => init());
let sequence = 0;
async function runtime() {
  return import(`../backend/src/config/api-runtime.js?test=${sequence++}`);
}

// Exercise the real Express router with HTTP streams, without opening a port.
async function request(app, path, body) {
  const chunks = [];
  const socket = new Duplex({
    read() {},
    write(chunk, encoding, callback) { chunks.push(Buffer.from(chunk)); callback(); },
  });
  const req = new IncomingMessage(socket);
  req.method = body === undefined ? 'GET' : 'POST';
  req.url = path;
  req.headers = { host: 'example.test' };
  if (body !== undefined) {
    const data = Buffer.from(JSON.stringify(body));
    req.headers['content-type'] = 'application/json';
    req.headers['content-length'] = String(data.length);
    req.push(data);
  }
  req.push(null);
  req.complete = true;
  const res = new ServerResponse(req);
  res.assignSocket(socket);
  const finished = new Promise((resolve, reject) => {
    res.once('finish', resolve);
    res.once('error', reject);
  });
  app(req, res);
  await finished;
  socket.destroy();
  const wire = Buffer.concat(chunks).toString();
  return { status: res.statusCode, body: JSON.parse(wire.split('\r\n\r\n').slice(1).join('\r\n\r\n')) };
}

test('cold-start initialization is shared by concurrent and warm requests', async () => {
  process.env.JWT_SECRET = 'test-secret-for-deployment-tests';
  let connections = 0;
  let indexes = 0;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  connect = async () => { connections++; await gate; };
  init = async () => { indexes++; };
  const { initializeApi } = await runtime();
  const pending = Array.from({ length: 10 }, () => initializeApi());
  assert.equal(connections, 1);
  release();
  await Promise.all(pending);
  await initializeApi();
  assert.equal(connections, 1);
  assert.equal(indexes, 1);
});

test('failed initialization can recover on the next request', async () => {
  let attempts = 0;
  connect = async () => { if (++attempts === 1) throw new Error('temporary database outage'); };
  init = async () => {};
  const { initializeApi } = await runtime();
  await assert.rejects(initializeApi(), /temporary/);
  await initializeApi();
  assert.equal(attempts, 2);
});

test('missing and placeholder JWT secrets are rejected before database access', async () => {
  connect = () => assert.fail('database initialization must not start');
  const { initializeApi } = await runtime();
  for (const secret of ['', 'replace-with-a-random-secret']) {
    process.env.JWT_SECRET = secret;
    await assert.rejects(initializeApi(), /JWT_SECRET/);
  }
  process.env.JWT_SECRET = 'test-secret-for-deployment-tests';
});

test('deployment routes /api/health and preserves query filters', async (t) => {
  const { createDeploymentApp } = await import('../backend/src/deployment-app.js');
  const app = createDeploymentApp(async () => {});
  const health = await request(app, '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.student, '2321032070');
  let received;
  t.mock.method(Event, 'find', (filter) => {
    received = filter;
    return { sort: async () => [] };
  });
  assert.deepEqual(await request(app, '/api/events?search=hello&category=Seminer'), { status: 200, body: [] });
  assert.deepEqual(received, { category: 'Seminer', title: { $regex: 'hello', $options: 'i' } });
  assert.equal((await request(app, '/api/missing')).status, 404);
});

test('deployment keeps JSON request parsing and registration errors', async (t) => {
  const { createDeploymentApp } = await import('../backend/src/deployment-app.js');
  const app = createDeploymentApp(async () => {});
  assert.equal((await request(app, '/api/auth/login', {})).status, 401);
  t.mock.method(User, 'exists', async () => true);
  const duplicate = await request(app, '/api/auth/register', {
    name: 'Test User', email: 'duplicate@example.com', password: 'password123',
  });
  assert.equal(duplicate.status, 409);
});

test('database startup errors return a retryable response without leaking secrets', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { createDeploymentApp } = await import('../backend/src/deployment-app.js');
  const app = createDeploymentApp(async () => { throw new Error('mongodb://user:secret@example.test'); });
  const result = await request(app, '/api/health');
  assert.equal(result.status, 503);
  assert.doesNotMatch(JSON.stringify(result.body), /secret|mongodb/);
});
