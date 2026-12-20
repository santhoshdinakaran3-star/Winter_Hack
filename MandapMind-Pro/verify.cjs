const { sample, solve } = require("./engine.js"),
  assert = require("node:assert/strict");
const d = sample();
function check() {
  const p = solve(d);
  assert.equal(
    new Set(
      [...p.tables.flatMap((t) => t.guests), ...p.waiting].map((g) => g.id),
    ).size,
    d.people.length,
  );
  for (let t of p.tables) {
    assert(t.guests.length <= 10 && (!t.closed || !t.guests.length));
    for (let g of t.guests)
      assert((!g.warm || t.score >= 55) && (!g.access || t.access));
    for (let pair of d.rules)
      assert(!pair.every((f) => t.guests.some((g) => g.family === f)));
  }
  d.map = p.map;
  console.log(p.seated, p.moved, p.waiting.length);
  return p;
}
assert.equal(check().seated, 400);
for (let i = 401; i <= 408; i++)
  d.people.push({ family: 81, id: i, access: true, warm: true });
assert.equal(check().seated, 408);
d.closed = [1, 2];
let p = check();
assert.equal(p.moved, 20);
assert.equal(p.waiting.length, 0);
d.gust = true;
check();
d.closed = Array.from({ length: 8 }, (_, i) => i + 1);
assert(check().waiting.length > 0);
