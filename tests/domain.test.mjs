import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOMAIN_RESTRICTION_ERROR,
  INVALID_EMAIL_ERROR,
  resolveInitialRole,
  validateEmailDomain,
} from '../src/utils/domain.ts';

test('allows valid @hbplus.fit corporate email (case-insensitive & trimmed)', () => {
  const result = validateEmailDomain('  Alice.Dev@HBPLUS.FIT  ', 'hbplus.fit', true);
  assert.equal(result.valid, true);
  assert.equal(result.normalizedEmail, 'alice.dev@hbplus.fit');
  assert.equal(result.domain, 'hbplus.fit');
  assert.equal(result.errorMessage, undefined);
});

test('blocks @gmail.com with exact required error message', () => {
  const result = validateEmailDomain('example@gmail.com', 'hbplus.fit', true);
  assert.equal(result.valid, false);
  assert.equal(result.domain, 'gmail.com');
  assert.equal(result.errorMessage, DOMAIN_RESTRICTION_ERROR);
  assert.equal(
    result.errorMessage,
    'Access restricted. Please login using your official domain email.'
  );
});

test('blocks domain spoofing attempts (prefix, suffix, subdomain, plus-addressing)', () => {
  const spoofs = [
    'user@hbplus.fit.evil.com',
    'user@not-hbplus.fit',
    'user@sub.hbplus.fit',
    'user+hbplus.fit@gmail.com',
    'hbplus.fit@yahoo.com',
  ];

  for (const email of spoofs) {
    const result = validateEmailDomain(email, 'hbplus.fit', true);
    assert.equal(result.valid, false, `Expected ${email} to be blocked`);
    assert.equal(result.errorMessage, DOMAIN_RESTRICTION_ERROR);
  }
});

test('blocks unverified email claims even if domain matches', () => {
  const result = validateEmailDomain('alice@hbplus.fit', 'hbplus.fit', false);
  assert.equal(result.valid, false);
  assert.equal(result.errorMessage, DOMAIN_RESTRICTION_ERROR);
});

test('rejects empty or malformed email addresses', () => {
  for (const bad of ['', '   ', 'not-an-email', 'a@b@hbplus.fit', '@hbplus.fit']) {
    const result = validateEmailDomain(bad, 'hbplus.fit', true);
    assert.equal(result.valid, false);
    assert.equal(result.errorMessage, INVALID_EMAIL_ERROR);
  }
});

test('assigns admin or user role based on allowlist', () => {
  const admins = ['admin@hbplus.fit', 'cto@hbplus.fit'];
  assert.equal(resolveInitialRole('ADMIN@hbplus.fit', admins), 'admin');
  assert.equal(resolveInitialRole('member@hbplus.fit', admins), 'user');
});
