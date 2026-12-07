import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { safeNext } from '../lib/safe-next';
test('allows local redirects', () => {
  assert.equal(safeNext('/checkout?next=1'), '/checkout?next=1');
  assert.equal(safeNext('/shop/../cart'), '/cart');
});
test('rejects external and normalized network-path redirects', () => {
  for (const value of ['https://evil.example','//evil.example','/x/..//evil.example','/%2e%2e//evil.example','/\\evil.example','/\t/evil.example',null]) assert.equal(safeNext(value), '/account');
});
