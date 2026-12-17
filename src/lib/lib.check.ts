// Run: node --experimental-strip-types src/lib/lib.check.ts
import assert from 'node:assert';
import { daysUntil, isoDay, monthGrid, monthStart, parseDay, showDay, weekIndex, weekStart } from './dates.ts';
import { balance, myShare, parseCents } from './money.ts';
import { matchOffers, type Offer } from './offers.ts';

const e = (paid_by: string, amount_cents: number) =>
  ({ id: '', paid_by, amount_cents, category_id: null, note: null, spent_on: '' });

assert.equal(parseCents('12,50'), 1250);
assert.equal(parseCents('0.1'), 10);
assert.equal(parseCents('-3'), null);
assert.equal(parseCents('abc'), null);
assert.equal(balance([e('a', 1000), e('b', 400)], 'a'), 300);
assert.equal(balance([e('a', 1000), e('b', 400)], 'b'), -300);
assert.equal(balance([], 'a'), 0);
// a earns 3000, b 1000: a bears 75 %. a paid 1000 -> b owes 250; b paid 400 -> a owes 300. Net: a owes 50.
const pro = myShare({ split_mode: 'income', split_pct: 50, split_owner: null }, 'a', 3000, 1000);
assert.equal(pro, 0.75);
assert.equal(balance([e('a', 1000), e('b', 400)], 'a', pro), -50);
assert.equal(myShare({ split_mode: 'income', split_pct: 50, split_owner: null }, 'a', 0, 0), 0.5);
assert.equal(myShare({ split_mode: 'custom', split_pct: 60, split_owner: 'a' }, 'a', 0, 0), 0.6);
assert.ok(Math.abs(myShare({ split_mode: 'custom', split_pct: 60, split_owner: 'a' }, 'b', 0, 0) - 0.4) < 1e-9);

assert.equal(isoDay(new Date(2026, 0, 5)), '2026-01-05');
assert.equal(monthStart(new Date(2026, 11, 15)), '2026-12-01');
assert.equal(isoDay(weekStart(new Date(2026, 11, 15))), '2026-12-14'); // Tuesday -> Monday
assert.equal(isoDay(weekStart(new Date(2026, 11, 20))), '2026-12-14'); // Sunday -> previous Monday
assert.equal(isoDay(weekStart(new Date(2026, 11, 14))), '2026-12-14'); // Monday stays
const dec = monthGrid(2026, 11); // 1 Dec 2026 is a Tuesday
assert.equal(dec[0], null);
assert.equal(dec[1], 1);
assert.equal(dec.length, 1 + 31);
// Consecutive weeks alternate; every day of a week shares its index (Mon 14 → Sun 20 Dec 2026).
assert.equal(weekIndex(new Date(2026, 11, 14)), weekIndex(new Date(2026, 11, 20, 23)));
assert.equal(weekIndex(new Date(2026, 11, 21)) - weekIndex(new Date(2026, 11, 14)), 1);
assert.equal(weekIndex(new Date(2026, 2, 30)) - weekIndex(new Date(2026, 2, 23)), 1); // across the March DST change
assert.equal(weekIndex(new Date(1970, 0, 5)), 0);
// Dates typed by hand.
assert.equal(parseDay('31/12/2027'), '2027-12-31');
assert.equal(parseDay(' 1/2/2026 '), '2026-02-01');
assert.equal(parseDay('31/02/2026'), null);
assert.equal(parseDay('2026-02-01'), null);
assert.equal(showDay('2027-12-31'), '31/12/2027');
assert.equal(daysUntil('2026-03-31', new Date(2026, 2, 1, 23, 0)), 30); // across the DST change
assert.equal(daysUntil('2026-02-27', new Date(2026, 2, 1)), -2);

// Offer targeting.
const offer = (id: string, o: Partial<Offer>): Offer => ({ id, partner: 'P', title: id, description: null, gain: null, url: 'https://x',
  lang: null, target_kind: null, target_category: null, min_cents: 0, sort: 0, ends_on: null, ...o });
const matched = matchOffers([
  offer('general', { sort: 9 }),
  offer('energy', { target_kind: 'energy', min_cents: 10000 }),
  offer('cheapEnergy', { target_kind: 'energy', min_cents: 20000 }),
  offer('food', { target_category: 'COURSES', min_cents: 30000 }),
  offer('korean', { lang: 'ko' }),
], 'fr', [{ kind: 'energy', amount_cents: 6000 }, { kind: 'energy', amount_cents: 5000 }], [{ name: 'Courses', cents: 42000 }]);
assert.deepEqual(matched.map((m) => m.offer.id), ['energy', 'food', 'general', 'cheapEnergy']); // relevant first, other language out
assert.deepEqual(matched[0].why, { kind: 'energy' }); // 60 + 50 € >= 100 €
assert.deepEqual(matched[1].why, { category: 'Courses' }); // case-insensitive
assert.equal(matched[3].why, null); // 110 € < 200 €

// An expense paid by a former member (deleted account) no longer counts in the balance.
assert.equal(balance([{ id: '1', paid_by: null, amount_cents: 5000, category_id: null, note: null, spent_on: '2026-01-01' }], 'me'), 0);

console.log('lib ok');

