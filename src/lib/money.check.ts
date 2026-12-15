// Run: node --experimental-strip-types src/lib/money.check.ts
import assert from 'node:assert';
import { balance, parseCents } from './money.ts';

const e = (paid_by: string, amount_cents: number) =>
  ({ id: '', paid_by, amount_cents, category: '', note: null, spent_on: '' });

assert.equal(parseCents('12,50'), 1250);
assert.equal(parseCents('0.1'), 10);
assert.equal(parseCents('-3'), null);
assert.equal(parseCents('abc'), null);
assert.equal(balance([e('a', 1000), e('b', 400)], 'a'), 300);
assert.equal(balance([e('a', 1000), e('b', 400)], 'b'), -300);
assert.equal(balance([], 'a'), 0);
console.log('money ok');
