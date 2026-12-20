const { plan, handler } = require("./solver");
const assert = require("node:assert/strict");
const a = plan(),
  b = plan(true, [], a.seats),
  c = plan(true, [1, 2], b.seats);
for (const p of [a, b, c]) {
  assert.equal(p.waiting.length, 0);
  assert.notEqual(p.seats[17], p.seats[18]);
  assert.equal(
    p.tables.reduce((s, t) => s + t.used, 0),
    p.total,
  );
  for (const t of p.tables) {
    assert(t.used <= 10 && (!t.closed || !t.used));
    for (const f of t.groups)
      assert((!f.access || t.access) && (!f.warm || t.warm));
  }
  console.log(
    p.total,
    "seated, moved",
    p.moves.reduce((s, m) => s + m.size, 0),
  );
}
assert.equal(a.total, 400);
assert.equal(b.total, 408);
assert.equal(b.moves.length, 0);
assert.equal(c.moves.length, 4);
assert(plan(true, [1, 2, 3, 4, 5, 6, 7, 8]).waiting.length > 0);
handler({ body: '{"late":true}' }).then((r) =>
  assert.equal(JSON.parse(r.body).total, 408),
);
