import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passwordValid } from '../password-policy.js';

test('new passwords require the configured length and all four character groups', () => {
  for (const password of ['Aa1!short', 'lowercase!123', 'UPPERCASE!123',
    'UpperLower!X', 'UpperLower123', 'UpperLower123🙂']) {
    assert.equal(passwordValid(password), false);
  }
  for (const password of ['Aa123456789!', 'Synthetic-Aa01', 'Aa123456789\\', 'Aa123456789`']) {
    assert.equal(passwordValid(password), true);
  }
});

test('the shared policy uses the UTF-8 byte ceiling, not a character ceiling', () => {
  assert.equal(passwordValid('Aa1!' + 'é'.repeat(34)), true);
  assert.equal(passwordValid('Aa1!' + 'é'.repeat(35)), false);
});
