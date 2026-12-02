import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import { Event } from '../src/models/event-model.js';
import { User } from '../src/models/user-model.js';

const serverPath = fileURLToPath(new URL('../src/server.js', import.meta.url));
const seedPath = fileURLToPath(new URL('../src/seed.js', import.meta.url));
const run = promisify(execFile);

test('server refuses to start without a configured JWT_SECRET', async () => {
  for (const JWT_SECRET of ['', 'replace-with-a-random-secret']) {
    await assert.rejects(run(process.execPath, [serverPath], {
      env: { ...process.env, JWT_SECRET }, timeout: 5000,
    }), { code: 1, stderr: /JWT_SECRET/ });
  }
});

test('seed is repeatable and a POST survives restarting the API', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'kampus-env-'));
  const uri = new URL(process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017');
  uri.pathname = `/kampus_server_test_${randomBytes(8).toString('hex')}`;
  const env = { ...process.env };
  delete env.PORT;
  delete env.MONGODB_URI;
  delete env.JWT_SECRET;
  delete env.JWT_EXPIRES_IN;
  delete env.DOTENV_CONFIG_PATH;
  const mongoosePath = import.meta.resolve('mongoose');
  const script = `import app from ${JSON.stringify(new URL('../src/app.js', import.meta.url).href)};
    import mongoose from ${JSON.stringify(mongoosePath)};
    const listen = app.listen.bind(app);
    app.listen = (port, callback) => {
      if (String(port) !== '0') throw new Error('PORT was not loaded from .env');
      if (mongoose.connection.readyState !== 1) throw new Error('Database is not connected');
      const server = listen(port, '127.0.0.1', () => { console.log('TEST_PORT=' + server.address().port); callback(); });
      return server;
    };
    await import(${JSON.stringify(serverPath)});`;
  let child;
  async function start() {
    child = spawn(process.execPath, ['--input-type=module', '-e', script], { cwd: directory, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const port = await new Promise((resolve, reject) => {
      let output = '';
      const timeout = setTimeout(() => reject(new Error('Server startup timed out: ' + output)), 5000);
      child.once('error', (error) => { clearTimeout(timeout); reject(error); });
      child.once('exit', (code) => { clearTimeout(timeout); reject(new Error('Server exited: ' + code + ' ' + output)); });
      child.stderr.on('data', (data) => { output += data; });
      child.stdout.on('data', (data) => {
        output += data;
        const match = output.match(/TEST_PORT=(\d+)/);
        if (match) { clearTimeout(timeout); resolve(match[1]); }
      });
    });
    return `http://127.0.0.1:${port}`;
  }
  async function stop() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }
  try {
    const secret = randomBytes(32).toString('hex');
    await writeFile(join(directory, '.env'), `PORT=0\nMONGODB_URI=${uri}\nJWT_SECRET=${secret}\nJWT_EXPIRES_IN=1h\n`, { mode: 0o600 });
    await mongoose.connect(uri.toString(), { serverSelectionTimeoutMS: 5000 });
    for (let i = 0; i < 2; i += 1) {
      const { stdout } = await run(process.execPath, [seedPath], { cwd: directory, env, timeout: 10000 });
      assert.match(stdout, /6 etkinlik eklendi/);
      assert.equal(await Event.countDocuments(), 6);
      assert.equal(await User.countDocuments(), 1);
      const seedOwner = await User.findOne().select('+passwordHash');
      assert.match(seedOwner.passwordHash, /^\$2[aby]\$10\$/);
      assert.equal(await Event.countDocuments({ owner: seedOwner._id }), 6);
      if (i === 0) {
        await User.create({ name: 'Geçici Kullanıcı', email: 'deleted@example.com', passwordHash: seedOwner.passwordHash });
      }
    }
    let base = await start();
    assert.equal((await (await fetch(base + '/events')).json()).length, 6);
    const credentials = { name: 'Kalıcı Kullanıcı', email: 'kalici@example.com', password: 'kalici123' };
    const register = await fetch(base + '/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
    });
    assert.equal(register.status, 201);
    const user = await register.json();
    const login = await fetch(base + '/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
    });
    assert.equal(login.status, 200);
    const { token } = await login.json();
    const created = await fetch(base + '/events', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: 'Kalıcı Etkinlik', category: 'Seminer', date: '01-12-2026' }),
    });
    assert.equal(created.status, 201);
    const event = await created.json();
    assert.equal(event.owner, user._id);
    assert.equal(await Event.countDocuments(), 7);
    await stop();
    base = await start();
    const me = await fetch(base + '/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(me.status, 200);
    assert.deepEqual(await me.json(), user);
    assert.equal((await (await fetch(base + '/events')).json()).length, 7);
    const detail = await fetch(base + '/events/' + event._id);
    assert.equal(detail.status, 200);
    assert.deepEqual(await detail.json(), event);
  } finally {
    try {
      await stop();
      if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
      await rm(directory, { recursive: true, force: true });
    }
  }
});
