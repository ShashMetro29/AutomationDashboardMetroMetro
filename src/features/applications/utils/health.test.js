import test from 'node:test';
import assert from 'node:assert/strict';

import { summarizeApplicationHealth, getHealthStatusMeta } from './health.js';
import {
  buildApplicationCreatePayload,
  buildEnvironmentCreatePayload,
  buildComponentCreatePayload,
} from './applicationPayloads.js';

test('buildApplicationCreatePayload strips nested environment and component fields', () => {
  const payload = buildApplicationCreatePayload({
    countryId: 3,
    name: ' Amazon ',
    code: ' AMAZON ',
    description: 'Amazon app',
    ownerTeam: ' Manisha ',
    documentationUrl: ' https://amazon.example.com ',
    environments: [{ name: 'PRODUCTION' }],
  });

  assert.deepEqual(payload, {
    countryId: 3,
    name: 'Amazon',
    code: 'AMAZON',
    description: 'Amazon app',
    ownerTeam: 'Manisha',
    documentationUrl: 'https://amazon.example.com',
  });
});

test('buildEnvironmentCreatePayload uses applicationId and excludes component data', () => {
  const payload = buildEnvironmentCreatePayload({
    applicationId: 31,
    name: ' PRODUCTION ',
    baseUrl: ' https://amazon.example.com ',
    enabled: true,
    components: [{ name: 'db' }],
  });

  assert.deepEqual(payload, {
    applicationId: 31,
    name: 'PRODUCTION',
    baseUrl: 'https://amazon.example.com',
    enabled: true,
  });
});

test('buildComponentCreatePayload keeps environment ownership and required component metadata', () => {
  const payload = buildComponentCreatePayload({
    environmentId: 15,
    name: ' PostgreSQs Primary ',
    componentType: 'DATABASE',
    hostName: 'db-primary.internal',
    port: 5432,
    technology: 'PostgreSQL',
    version: '15',
    isCritical: true,
    enabled: true,
    endpoint: 'https://example.com',
  });

  assert.deepEqual(payload, {
    environmentId: 15,
    name: 'PostgreSQs Primary',
    componentType: 'DATABASE',
    hostName: 'db-primary.internal',
    port: 5432,
    technology: 'PostgreSQL',
    version: '15',
    isCritical: true,
  });
});

test('summarizeApplicationHealth prefers the worst nested health status', () => {
  const app = {
    environments: [
      {
        health: { status: 'UP', latencyMs: 120, checkedAt: '2026-11-09T05:13:53.109Z', message: 'Request succeeded' },
        components: [
          { health: { status: 'UP', latencyMs: 200, message: 'Up' } },
          { health: { status: 'DOWN', code: 'ENOTFOUND', message: 'Host unreachable', latencyMs: 350 } },
        ],
      },
    ],
  };

  const summary = summarizeApplicationHealth(app);

  assert.equal(summary.status, 'DOWN');
  assert.equal(summary.downCount, 1);
  assert.equal(summary.upCount, 2);
  assert.equal(summary.message, 'Host unreachable');
});

test('getHealthStatusMeta maps UP into a user-friendly label', () => {
  const meta = getHealthStatusMeta('UP');

  assert.equal(meta.label, 'Healthy');
  assert.equal(meta.color, 'success');
});
