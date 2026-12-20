// Each family stays together. Tables 1–8 have wheelchair space.
function plan(late = false, closed = [], previous = {}) {
  const families = Array.from({ length: 80 }, (_, i) => ({
    id: i + 1,
    size: 5,
    access: i < 6,
    warm: i < 16,
  }));
  if (late) families.push({ id: 81, size: 8, access: true, warm: true });
  const tables = Array.from({ length: 44 }, (_, i) => ({
    id: i + 1,
    access: i < 8,
    warm: i < 32,
    closed: closed.includes(i + 1),
    used: 0,
    groups: [],
  }));
  const seats = {},
    waiting = [],
    moves = [];
  function fits(f, t) {
    return (
      !t.closed &&
      t.used + f.size <= 10 &&
      (!f.access || t.access) &&
      (!f.warm || t.warm) &&
      !t.groups.some((g) => [17, 18].includes(g.id) && [17, 18].includes(f.id))
    );
  }
  function place(f, t) {
    t.used += f.size;
    t.groups.push(f);
    seats[f.id] = t.id;
  }
  // Keep valid assignments, then repair displaced groups.
  const pending = [];
  for (const f of families) {
    const t = tables[previous[f.id] - 1];
    if (t && fits(f, t)) place(f, t);
    else pending.push(f);
  }
  for (const f of pending) {
    const cost = (t) =>
      100 * Number(t.access && !f.access) +
      10 * Number(t.warm && !f.warm) -
      t.used;
    const t = tables
      .filter((t) => fits(f, t))
      .sort((a, b) => cost(a) - cost(b))[0];
    if (!t) {
      waiting.push(f);
      continue;
    }
    place(f, t);
    if (previous[f.id])
      moves.push({
        family: f.id,
        from: previous[f.id],
        to: t.id,
        size: f.size,
      });
  }
  return {
    tables,
    seats,
    waiting,
    moves,
    total: families.reduce((s, f) => s + f.size, 0),
  };
}
if (typeof exports !== "undefined") {
  exports.plan = plan;
  exports.handler = async (event) => {
    const x = event.body ? JSON.parse(event.body) : event;
    return {
      statusCode: 200,
      body: JSON.stringify(plan(x.late, x.closed, x.previous)),
    };
  };
}
