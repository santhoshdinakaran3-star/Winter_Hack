const series = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
function sample() {
  const names =
    "Anjali Karthik Meera Ravi Priya Aarav Kavya Nila Vijay Arjun Asha Bala Anu Devi Arun Maya Isha Uma Kiran Sanjay".split(
      " ",
    );
  const last =
    "Raman Kumar Rajan Iyer Murali Das Anand Nair Bose Rao Lal Shah Sen Pillai Mani Krishnan Dasan Babu Mohan Roy".split(
      " ",
    );
  return {
    title: "Meera & Arjun",
    venue: 0,
    closed: [],
    rules: [[17, 18]],
    map: {},
    gust: false,
    people: series(400, (i) => ({
      id: i,
      name: names[(i - 1) % 20] + " " + last[Math.floor((i - 1) / 20)],
      family: Math.ceil(i / 5),
      access: i <= 30 && i % 5 === 1,
      warm: i <= 80 && i % 5 === 1,
    })),
  };
}
function solve(d) {
  const groups = new Map(),
    tables = series(44, (id) => {
      const warmth =
        100 -
        15 * Math.floor((id - 1) / 11) -
        (id > 32 ? 20 : 0) -
        (d.gust && id % 11 <= 2 ? 55 : 0);
      return {
        id,
        access: id <= 8,
        score: Math.max(0, warmth),
        closed: d.closed.includes(id),
        guests: [],
      };
    });
  for (const g of d.people) {
    if (!groups.has(g.family)) groups.set(g.family, []);
    groups.get(g.family).push(g);
  }
  const map = {},
    waiting = [],
    changes = [];
  function fits(t, f, m) {
    return (
      t &&
      !t.closed &&
      t.guests.length + m.length <= 10 &&
      (!m.some((g) => g.access) || t.access) &&
      (!m.some((g) => g.warm) || t.score >= 55) &&
      !d.rules.some(
        (pair) =>
          pair.includes(f) && t.guests.some((g) => pair.includes(g.family)),
      )
    );
  }
  function put(t, f, m) {
    map[f] = t.id;
    t.guests.push(...m);
    if (d.map[f] && d.map[f] !== t.id)
      changes.push({ family: f, from: d.map[f], to: t.id, count: m.length });
  }
  const priority = (m) =>
    m.some((g) => g.access) ? 2 : m.some((g) => g.warm) ? 1 : 0;
  let todo = [];
  for (const [f, m] of [...groups].sort(
    (a, b) => priority(b[1]) - priority(a[1]),
  )) {
    const t = tables[d.map[f] - 1];
    if (fits(t, f, m)) put(t, f, m);
    else todo.push([f, m]);
  }
  for (const [f, m] of todo) {
    const cost = (t) =>
      Number(t.access && !m.some((g) => g.access)) * 100 -
      t.guests.length +
      (priority(m) ? -t.score : t.score * 0.05);
    const t = tables
      .filter((t) => fits(t, f, m))
      .sort((a, b) => cost(a) - cost(b))[0];
    if (t) put(t, f, m);
    else waiting.push(...m);
  }
  const seated = d.people.length - waiting.length;
  return {
    map,
    tables,
    waiting,
    changes,
    seated,
    open: 440 - d.closed.length * 10 - seated,
    moved: changes.reduce((a, x) => a + x.count, 0),
  };
}
if (typeof module !== "undefined") module.exports = { sample, solve };
