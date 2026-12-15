// Run: node --experimental-strip-types src/lib/lib.check.ts
import assert from 'node:assert';
import { isoDay, monthGrid, monthStart, weekStart } from './dates.ts';
import { balance, parseCents } from './money.ts';

const e = (paid_by: string, amount_cents: number) =>
  ({ id: '', paid_by, amount_cents, category_id: null, note: null, spent_on: '' });

assert.equal(parseCents('12,50'), 1250);
assert.equal(parseCents('0.1'), 10);
assert.equal(parseCents('-3'), null);
assert.equal(parseCents('abc'), null);
assert.equal(balance([e('a', 1000), e('b', 400)], 'a'), 300);
assert.equal(balance([e('a', 1000), e('b', 400)], 'b'), -300);
assert.equal(balance([], 'a'), 0);

assert.equal(isoDay(new Date(2026, 0, 5)), '2026-01-05');
assert.equal(monthStart(new Date(2026, 11, 15)), '2026-12-01');
assert.equal(isoDay(weekStart(new Date(2026, 11, 15))), '2026-12-14'); // Tuesday -> Monday
assert.equal(isoDay(weekStart(new Date(2026, 11, 20))), '2026-12-14'); // Sunday -> previous Monday
assert.equal(isoDay(weekStart(new Date(2026, 11, 14))), '2026-12-14'); // Monday stays
const dec = monthGrid(2026, 11); // 1 Dec 2026 is a Tuesday
assert.equal(dec[0], null);
assert.equal(dec[1], 1);
assert.equal(dec.length, 1 + 31);
console.log('lib ok');
