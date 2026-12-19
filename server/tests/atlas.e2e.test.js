import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, it } from 'node:test';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from '../src/config/db.js';
import app from '../src/app.js';
import { Incident } from '../src/models/Incident.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const enabled = process.env.RUN_ATLAS_E2E === 'true';
const mongoUri = process.env.MONGODB_URI?.trim();
let server;
let baseUrl;
let baseline;
const createdIds = new Set();

async function request(path, options) {
  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    ...options,
    headers: {
      ...(options?.body ? { 'content-type': 'application/json' } : {}),
      ...options?.headers,
    },
  });
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
}

function record(title, severity) {
  return {
    title,
    description: `Temporary integration record ${title}. It is deleted by the test cleanup.`.slice(0, 160),
    service: `CloudPulse ${title}`,
    environment: 'Development',
    severity,
    reporter: { name: 'CloudPulse E2E', email: 'cloudpulse-e2e@example.invalid' },
  };
}

before(async () => {
  if (!enabled) return;
  if (!mongoUri) throw new Error('RUN_ATLAS_E2E is enabled, but MONGODB_URI is absent from server/.env.');
  await connectDatabase(mongoUri);
  await Incident.init();
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const response = await request('/dashboard/stats');
  assert.equal(response.response.status, 200, 'Dashboard statistics should be available from Atlas.');
  baseline = response.body.data;
}, { timeout: 45_000 });

after(async () => {
  if (!enabled) return;
  if (baseUrl && getDatabaseStatus() === 'connected') {
    for (const id of createdIds) {
      try {
        await request(`/incidents/${id}`, { method: 'DELETE' });
      } catch {
        // Continue cleaning other records if a request fails.
      }
    }
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
});

it('verifies Atlas-backed incident CRUD, filters, pagination, validation and statistics', {
  skip: !enabled,
  timeout: 90_000,
}, async () => {
  const health = await request('/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.body.database, 'connected');

  const marker = `CP-E2E-${randomUUID()}`;
  const firstTitle = `${marker}-Critical`;
  const secondTitle = `${marker}-Medium`;

  const createdFirst = await request('/incidents', { method: 'POST', body: JSON.stringify(record(firstTitle, 'Critical')) });
  assert.equal(createdFirst.response.status, 201, createdFirst.body?.message);
  const first = createdFirst.body.data;
  createdIds.add(first._id);
  assert.equal(first.status, 'Open');

  const createdSecond = await request('/incidents', { method: 'POST', body: JSON.stringify(record(secondTitle, 'Medium')) });
  assert.equal(createdSecond.response.status, 201, createdSecond.body?.message);
  const second = createdSecond.body.data;
  createdIds.add(second._id);

  const detail = await request(`/incidents/${first._id}`);
  assert.equal(detail.response.status, 200);
  assert.equal(detail.body.data._id, first._id);

  const updated = await request(`/incidents/${first._id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...record(`${marker}-Edited`, 'High'), assignee: { name: 'E2E Assignee', email: 'assignee-e2e@example.invalid' } }),
  });
  assert.equal(updated.response.status, 200, updated.body?.message);
  assert.equal(updated.body.data.title, `${marker}-Edited`);
  assert.equal(updated.body.data.severity, 'High');

  const patched = await request(`/incidents/${first._id}`, {
    method: 'PATCH',
    body: JSON.stringify({ service: 'CloudPulse E2E Patched Service' }),
  });
  assert.equal(patched.response.status, 200, patched.body?.message);
  assert.equal(patched.body.data.service, 'CloudPulse E2E Patched Service');
  assert.equal(patched.body.data.assignee.email, 'assignee-e2e@example.invalid');

  const resolved = await request(`/incidents/${first._id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'Resolved' }),
  });
  assert.equal(resolved.response.status, 200, resolved.body?.message);
  assert.equal(resolved.body.data.status, 'Resolved');
  assert.ok(resolved.body.data.resolvedAt);

  const reopened = await request(`/incidents/${first._id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'Investigating' }),
  });
  assert.equal(reopened.response.status, 200, reopened.body?.message);
  assert.equal(reopened.body.data.status, 'Investigating');
  assert.equal(reopened.body.data.resolvedAt, null);

  const stats = await request('/dashboard/stats');
  assert.equal(stats.response.status, 200);
  assert.equal(stats.body.data.total, baseline.total + 2);
  assert.equal(stats.body.data.byStatus.Open, baseline.byStatus.Open + 1);
  assert.equal(stats.body.data.byStatus.Investigating, baseline.byStatus.Investigating + 1);
  assert.equal(stats.body.data.bySeverity.High, baseline.bySeverity.High + 1);
  assert.equal(stats.body.data.bySeverity.Medium, baseline.bySeverity.Medium + 1);

  const search = new URLSearchParams({ search: `"${marker}"`, page: '1', limit: '10' });
  const searched = await request(`/incidents?${search}`);
  assert.equal(searched.response.status, 200);
  assert.equal(searched.body.pagination.totalItems, 2);
  assert.equal(searched.body.data.length, 2);

  const filteredQuery = new URLSearchParams({ search: `"${marker}"`, severity: 'High', status: 'Investigating' });
  const filtered = await request(`/incidents?${filteredQuery}`);
  assert.equal(filtered.response.status, 200);
  assert.equal(filtered.body.pagination.totalItems, 1);
  assert.equal(filtered.body.data[0]._id, first._id);

  const pageOneQuery = new URLSearchParams({ search: `"${marker}"`, page: '1', limit: '1', sortBy: 'title', order: 'asc' });
  const pageTwoQuery = new URLSearchParams({ search: `"${marker}"`, page: '2', limit: '1', sortBy: 'title', order: 'asc' });
  const pageOne = await request(`/incidents?${pageOneQuery}`);
  const pageTwo = await request(`/incidents?${pageTwoQuery}`);
  assert.equal(pageOne.body.pagination.totalPages, 2);
  assert.equal(pageTwo.body.pagination.page, 2);
  assert.notEqual(pageOne.body.data[0]._id, pageTwo.body.data[0]._id);

  const invalid = await request('/incidents', {
    method: 'POST',
    body: JSON.stringify({ ...record(`${marker}-Invalid`, 'Urgent') }),
  });
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.body.message, 'Validation failed');

  const deleted = await request(`/incidents/${first._id}`, { method: 'DELETE' });
  assert.equal(deleted.response.status, 204);
  createdIds.delete(first._id);
  const missing = await request(`/incidents/${first._id}`);
  assert.equal(missing.response.status, 404);

  const afterDeleteStats = await request('/dashboard/stats');
  assert.equal(afterDeleteStats.body.data.total, baseline.total + 1);
  assert.equal(afterDeleteStats.body.data.byStatus.Open, baseline.byStatus.Open + 1);

  const deletedSecond = await request(`/incidents/${second._id}`, { method: 'DELETE' });
  assert.equal(deletedSecond.response.status, 204);
  createdIds.delete(second._id);

  const finalStats = await request('/dashboard/stats');
  assert.equal(finalStats.body.data.total, baseline.total);
  assert.deepEqual(finalStats.body.data.byStatus, baseline.byStatus);
  assert.deepEqual(finalStats.body.data.bySeverity, baseline.bySeverity);
});
