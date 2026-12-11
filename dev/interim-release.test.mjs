import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('public website has no account navigation or hosted API entry point', () => {
  assert.ok(!existsSync(new URL('../api/auth.js', import.meta.url)));
  assert.doesNotMatch(read('script.js'), /(?:data-account|data-session-link|staff-access\.html|\baccount\.html|\bme\.html|\baccount-nav\.js)/);
  assert.doesNotMatch(read('membership.html'), /\bme\.html|<form\b|checkout/i);
  assert.match(read('membership.html'), /No membership or billing is active/);
});

test('public hosting blocks form actions and does not deploy the review or rollback branches', () => {
  const config = JSON.parse(read('vercel.json'));
  const defaults = config.headers.find((rule) => rule.source === '/(.*)');
  const headers = Object.fromEntries(defaults.headers.map(({ key, value }) => [key, value]));
  assert.match(headers['Content-Security-Policy'], /form-action 'none'/);
  assert.match(headers['Content-Security-Policy'], /connect-src 'none'/);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(config.git.deploymentEnabled['codex/interim-public'], false);
  assert.equal(config.git.deploymentEnabled['codex/interim-rollback'], false);
});
