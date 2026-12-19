import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

describe('CloudPulse API without MongoDB', () => {
  it('reports the database as unavailable without crashing', async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.status, 'unavailable');
    assert.equal(body.database, 'disconnected');
  });

  it('returns a clear unavailable response for data-backed routes', async () => {
    const response = await fetch(`${baseUrl}/api/v1/incidents`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.match(body.message, /Database is unavailable/);
  });

  it('validates incident input before attempting database access', async () => {
    const response = await fetch(`${baseUrl}/api/v1/incidents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'x', severity: 'Urgent' }),
    });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.ok(body.details.some((detail) => detail.field === 'title'));
    assert.ok(body.details.some((detail) => detail.field === 'severity'));
  });

  it('rejects invalid lifecycle values before database access', async () => {
    const response = await fetch(`${baseUrl}/api/v1/incidents/665f1c8b6e3b3f42b9d8a101/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'Paused' }),
    });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.ok(body.details.some((detail) => detail.field === 'status'));
  });

  it('returns predictable errors for malformed JSON and unknown routes', async () => {
    const malformed = await fetch(`${baseUrl}/api/v1/incidents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).message, 'Request body contains invalid JSON');

    const missing = await fetch(`${baseUrl}/api/no-such-route`);
    assert.equal(missing.status, 404);
    assert.match((await missing.json()).message, /Route not found/);
  });
});
