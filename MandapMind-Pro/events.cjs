const crypto = require("node:crypto"),
  { sample, solve } = require("./engine.js");
const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};
const id = () => crypto.randomBytes(8).toString("hex");
function check(d) {
  const num = (v) => Number.isSafeInteger(v) && v >= 1 && v <= 999999;
  const text = (v, n) => typeof v === "string" && v.trim() && v.length <= n;
  if (
    !text(d.title, 60) ||
    !text(d.place, 100) ||
    !text(d.date, 30) ||
    !Number.isFinite(Date.parse(d.date)) ||
    ![0, 1, 2].includes(d.venue) ||
    !Array.isArray(d.people) ||
    d.people.length > 1000 ||
    !Array.isArray(d.rules) ||
    d.rules.length > 1000 ||
    !Array.isArray(d.closed) ||
    !d.closed.every((t) => num(t) && t <= 44) ||
    typeof d.gust !== "boolean"
  )
    fail("Review event details.");
  const seen = new Set();
  for (const g of d.people) {
    if (
      !num(g.id) ||
      seen.has(g.id) ||
      !num(g.family) ||
      g.family > 9999 ||
      !text(g.name, 60) ||
      typeof g.access !== "boolean" ||
      typeof g.warm !== "boolean"
    )
      fail("Invalid or duplicate guest.");
    seen.add(g.id);
  }
  if (
    !d.rules.every(
      (r) =>
        Array.isArray(r) && r.length === 2 && r.every(num) && r[0] !== r[1],
    )
  )
    fail("Check relationship rules.");
  d.closed = [...new Set(d.closed)];
  d.map = Object.fromEntries(
    Object.entries(d.map || {}).filter(
      ([k, v]) => /^\d+$/.test(k) && num(v) && v <= 44,
    ),
  );
  // Persist only known fields and numeric movement records.
  if (d.last) {
    if (
      !text(d.last.reason, 2000) ||
      !Number.isSafeInteger(d.last.moved) ||
      !Array.isArray(d.last.changes) ||
      d.last.changes.some((m) => ![m.family, m.from, m.to, m.count].every(num))
    )
      fail("Invalid change history.");
  }
  d.map = solve(d).map;
  d.arrivals = [...new Set((d.arrivals || []).filter((v) => seen.has(v)))];
  d.shared = [
    ...new Set(
      (d.shared || []).filter(
        (v) => num(v) && d.people.some((g) => g.family === v),
      ),
    ),
  ];
}
function build(body) {
  const d = sample();
  d.demo = !!body.demo;
  if (!body.demo) {
    d.people = [];
    d.rules = [];
  } else for (const g of d.people) if (g.id > 300) g.family = 100 + g.id;
  return {
    ...d,
    id: id(),
    version: 0,
    title: body.title,
    place: body.place,
    date: body.date,
    venue: body.venue,
    arrivals: [],
    shared: body.demo ? Array.from({ length: 60 }, (_, i) => i + 1) : [],
  };
}
module.exports = { check, build, fail };
module.exports.reconcile = function (d, prev) {
  if (!prev) return;
  const before = new Map(prev.people.map((g) => [g.id, prev.map[g.family]]));
  const moves = new Map();
  for (const person of d.people) {
    const from = before.get(person.id),
      to = d.map[person.family];
    if (!from || !to || from === to) continue;
    const k = [person.family, from, to].join("-");
    if (!moves.has(k))
      moves.set(k, { family: person.family, from, to, count: 0 });
    moves.get(k).count++;
  }
  if (
    !moves.size &&
    JSON.stringify(d.map) === JSON.stringify(prev.map) &&
    JSON.stringify(d.last) === JSON.stringify(prev.last)
  )
    return;
  const changes = [...moves.values()];
  d.last = {
    changes,
    moved: changes.reduce((n, c) => n + c.count, 0),
    reason: d.last?.reason || "Revised plan",
  };
};
