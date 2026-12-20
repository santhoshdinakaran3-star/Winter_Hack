const $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const tabs = [
  "Overview",
  "Venues",
  "Guests",
  "Relationships",
  "Seating",
  "Comfort",
  "Live event",
  "Invitations",
  "AI planner",
  "Audit",
];
const venues = ["Rose Palace", "Jasmine Court", "Twilight Hall"];
let d = sample(),
  p,
  tab = "Overview",
  focusId = 1,
  guest = 1,
  undo = null,
  filter = "",
  pending;
let saving = false;
async function save() {
  if (!d.id) return;
  saving = true;
  document.body.inert = true;
  $("save").textContent = "Saving…";
  try {
    const saved = await api("/api/events/" + d.id, "PUT", d);
    d = saved;
    $("save").textContent = "Saved · version " + d.version;
  } catch (e) {
    alert(e.message + " Your edit was not saved. Reloading saved event.");
    location.reload();
  } finally {
    saving = false;
    document.body.inert = false;
  }
}
function calculate(persist = true) {
  p = solve(d);
  d.map = p.map;
  for (const t of p.tables) t.guests.sort((a, b) => a.id - b.id);
  if (persist) save();
}
calculate(false);
window.hallState = () => ({
  tables: p.tables,
  venue: d.venue,
  focus: focusId,
  heat: tab === "Comfort",
});
window.pickTable = (n) => {
  focusId = n;
  go("Seating");

  $("studio").scrollIntoView();
};
const btn = (name, action, light = false) =>
  '<button class="' +
  (light ? "light" : "") +
  '" onclick="' +
  action +
  '">' +
  name +
  "</button>";
const jump = (t) => btn(t, "go('" + t + "')", true);
function metric(x = p) {
  return (
    '<div class="metrics">' +
    [
      ["Seated", x.seated],
      ["Open places", x.open],
      ["Waiting", x.waiting.length],
      ["Guests moved", x === p ? d.last?.moved || 0 : x.moved],
    ]
      .map(
        ([k, v]) =>
          "<article><label>" +
          k.toUpperCase() +
          "</label><strong>" +
          v +
          "</strong></article>",
      )
      .join("") +
    "</div>"
  );
}
function go(t) {
  if (!d.id) return;
  tab = t;
  history.pushState({}, "", eventPath() + "/" + slug(t));
  activePage = location.pathname;
  document.body.className = "workspace";
  $("home").hidden = true;
  $("studio").hidden = false;
  render();
  $("studio").scrollIntoView({ behavior: "instant" });
}
function closeModal() {
  $("modal").close();
}
function modal(html) {
  $("modal").innerHTML = html;
  if (!$("modal").open) $("modal").showModal();
}
function change(fn, reason) {
  const next = structuredClone(d);
  fn(next);
  const proposal = solve(next);
  pending = { next, reason, proposal };
  modal(
    "<label>REVIEW CHANGES</label><h3>" +
      esc(reason) +
      "</h3>Seated " +
      p.seated +
      " → " +
      proposal.seated +
      " · " +
      proposal.moved +
      " moving tables · " +
      proposal.waiting.length +
      " waiting" +
      moves(proposal) +
      (proposal.waiting.length
        ? "<p>Review unseated families " +
          [...new Set(proposal.waiting.map((g) => g.family))].join(", ") +
          ". Try reopening tables or changing the rules.</p>"
        : "") +
      '<div class="row">' +
      btn("Apply changes", "approve()") +
      btn("Cancel", "closeModal()", true) +
      "</div>",
  );
}
function approve() {
  undo = d;
  d = pending.next;
  const x = pending.proposal;
  d.last = { reason: pending.reason, changes: x.changes, moved: x.moved };
  focusId = x.changes[0]?.to || focusId;
  closeModal();
  calculate();
  render();
}
function restore() {
  if (undo) {
    d = undo;
    undo = null;
    calculate();
    render();
  }
}
function resetDemo() {
  if (confirm("Restore the original 400 demo guests and venue?")) {
    undo = d;
    d = {
      ...d,
      ...sample(),
      title: d.title,
      venue: d.venue,
      shared: [],
      arrivals: [],
      last: null,
    };
    mixDemo(d);
    focusId = 1;
    guest = 1;
    filter = "";
    calculate();
    render();
  }
}
function moves(x) {
  return (
    '<div class="scroll">' +
    x.changes
      .map(
        (m) =>
          "<p>Family " +
          m.family +
          " · T" +
          m.from +
          " → T" +
          m.to +
          " · " +
          m.count +
          " guests</p>",
      )
      .join("") +
    "</div>"
  );
}
function last() {
  return (
    "<hr><label>LAST CHANGE</label><p>" +
    esc(d.last?.reason || "Initial plan") +
    "</p>" +
    (d.last ? moves(d.last) : "") +
    (undo ? btn("Undo last change", "restore()", true) : "")
  );
}

function overview() {
  const passCount = passes().size;
  return (
    '<div class="banner"><div><label>' +
    esc(d.date.replace("T", " · ")) +
    "　 /　 " +
    esc(d.place) +
    "</label><h3>" +
    venues[d.venue] +
    "</h3><p>" +
    d.people.length +
    " guests · " +
    passCount +
    " passes · " +
    d.arrivals.length +
    ' checked in</p><div class="row">' +
    btn("Plan with AI", "goAI()") +
    '<a class="link" href="' +
    eventPath() +
    '/tour#tour">Explore 3D ↗</a></div></div><img src="/venue' +
    d.venue +
    '.jpg" alt="Venue"></div>' +
    metric() +
    '<div class="deck">' +
    [
      [
        "01",
        "Guest list",
        "Keep families together and note access needs.",
        "Guests",
        "Relationships",
      ],
      [
        "02",
        "Room plan",
        "Review the winter zones and check every table.",
        "Seating",
        "Comfort",
      ],
      [
        "03",
        "At the door",
        "Issue passes, record arrivals and resolve changes.",
        "Invitations",
        "Live event",
      ],
    ]
      .map(
        ([i, t, desc, a, b]) =>
          "<article><label>" +
          i +
          "</label><h3>" +
          t +
          "</h3><p>" +
          desc +
          '</p><div class="row">' +
          jump(a) +
          jump(b) +
          "</div></article>",
      )
      .join("") +
    "</div><article>" +
    btn("Edit wedding details", "editDetails()", true) +
    last() +
    "</article>"
  );
}
function editDetails() {
  modal(
    '<h3>Wedding details</h3><form id="details"><input name="title" required maxlength="60" value="' +
      esc(d.title) +
      '"><input type="datetime-local" required name="date" value="' +
      esc(d.date) +
      '"><input name="place" required maxlength="100" value="' +
      esc(d.place) +
      '"><button>Save</button></form>' +
      btn("Cancel", "closeModal()", true),
  );
  $("details").onsubmit = async (e) => {
    e.preventDefault();
    Object.assign(d, Object.fromEntries(new FormData(e.target)));
    undo = null;
    closeModal();
    await save();
    render();
  };
}
async function choose(i) {
  if (i !== d.venue) {
    d.venue = i;
    undo = null;
    await save();
  }
  location.href = eventPath() + "/tour#tour";
}
function venueList() {
  return (
    '<p>44 tables · 440 places each. Switching venues preserves your guest list and table numbers.</p><div class="deck">' +
    venues
      .map(
        (v, i) =>
          '<article><img class="art" src="/venue' +
          i +
          '.jpg" alt="' +
          v +
          '"><h3>' +
          v +
          "</h3><p>" +
          descs[i] +
          "</p>" +
          btn(
            d.venue === i ? "Selected · View 3D" : "Use venue & tour",
            "choose(" + i + ")",
          ) +
          "</article>",
      )
      .join("") +
    "</div>"
  );
}

function seat(g) {
  const id = p.map[g.family];
  return id
    ? "T" +
        id +
        " · Seat " +
        (p.tables[id - 1].guests.findIndex((x) => x.id === g.id) + 1)
    : "Waiting";
}
function peopleList() {
  return (
    '<article><div class="row"><input id="query" aria-label="Search guests" placeholder="Guest name, ID or family" value="' +
    esc(filter) +
    '" oninput="filter=this.value;rows()">' +
    btn("＋ Guest", "editGuest()") +
    btn("Export CSV", "downloadCSV()", true) +
    '</div><div class="row"><label>IMPORT CSV</label><input aria-label="Import CSV" type="file" accept=".csv" onchange="importGuests(this.files[0]);this.value=&quot;&quot;"><a href="/sample.csv" download>Sample CSV ↓</a></div><div class="scroll"><table><thead><tr><th>Guest</th><th>Family</th><th>Needs</th><th>Place</th><th>Actions</th></tr></thead><tbody id="people"></tbody></table></div></article>'
  );
}
function rows() {
  $("people").innerHTML =
    d.people
      .filter(
        (g) =>
          g.name.toLowerCase().includes(filter.toLowerCase()) ||
          [g.family, g.id].includes(+filter),
      )
      .map(
        (g) =>
          "<tr><td>" +
          g.id +
          " · " +
          esc(g.name) +
          "</td><td>" +
          g.family +
          "</td><td>" +
          (g.access ? "Wheelchair " : "") +
          (g.warm ? "Warm" : "") +
          "</td><td>" +
          seat(g) +
          "</td><td>" +
          btn("Edit", "editGuest(" + g.id + ")", true) +
          " " +
          btn("Pass", "pass(" + g.id + ")") +
          "</td></tr>",
      )
      .join("") || '<tr><td colspan="5">No matching guests.</td></tr>';
}
function downloadCSV() {
  const data = [
    "id,name,family,access,warm,place",
    ...d.people.map((g) =>
      [g.id, g.name, g.family, g.access, g.warm, seat(g)]
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    ),
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data.join("\r\n")], { type: "text/csv" }),
  );
  a.download = "seating.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function editGuest(id = 0) {
  const g = d.people.find((x) => x.id === id);
  modal(
    "<h3>" +
      (id ? "Edit" : "Add") +
      ' guest</h3><form id="editor">Name<input name="person" maxlength="60" required pattern=".*\\S.*" value="' +
      esc(g?.name || "") +
      '">Family number<input name="family" type="number" min="1" max="9999" required value="' +
      (g?.family || "") +
      '"><p><input type="checkbox" name="access" ' +
      (g?.access ? "checked" : "") +
      '> Wheelchair access</p><p><input type="checkbox" name="warm" ' +
      (g?.warm ? "checked" : "") +
      '> Warm seating</p><button>Review</button></form><div class="row">' +
      btn("Cancel", "closeModal()", true) +
      (id ? btn("Remove", "removeGuest(" + id + ")", true) : "") +
      "</div>",
  );
  $("editor").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target),
      x = {
        name: f.get("person").trim(),
        family: +f.get("family"),
        id: id || Math.max(408, ...d.people.map((y) => y.id)) + 1,
        access: f.has("access"),
        warm: f.has("warm"),
      };
    change((n) => {
      if (id) n.people[n.people.findIndex((y) => y.id === id)] = x;
      else n.people.push(x);
    }, "Save " + x.name);
  };
}
function removeGuest(id) {
  change((n) => {
    n.people = n.people.filter((g) => g.id !== id);
  }, "Remove guest " + id);
}
function relationships() {
  const opts = [...new Set(d.people.map((g) => g.family))]
    .sort((a, b) => a - b)
    .map((f) => '<option value="' + f + '">Family ' + f + "</option>")
    .join("");
  return (
    '<article><h3>Family relationships</h3>Members of each family sit together. Add a rule to keep two families at separate tables.<div class="row"><select aria-label="First family" id="fa">' +
    opts +
    '</select><select aria-label="Second family" id="fb">' +
    opts +
    "</select>" +
    btn("Keep apart", "separate()") +
    "</div>" +
    d.rules
      .map(
        ([a, b], i) =>
          '<div class="row"><svg class="graph" viewBox="0 0 400 66"><path stroke="#b56066" stroke-dasharray="5 4" d="M70 33H330"/><g fill="#74203b"><circle cx="70" cy="33" r="30"/><circle cx="330" cy="33" r="30"/></g><g text-anchor="middle" fill="white"><text x="70" y="38">F' +
          a +
          '</text><text x="330" y="38">F' +
          b +
          '</text><text fill="#74203b" x="200" y="23">Separate tables</text></g></svg>' +
          btn("Remove rule", "dropRule(" + i + ")", true) +
          "</div>",
      )
      .join("") +
    "</article>"
  );
}
function separate() {
  const a = +$("fa").value,
    b = +$("fb").value;
  if (!a || a === b || d.rules.some((r) => r.includes(a) && r.includes(b)))
    return alert("Choose two different families without an existing rule.");
  change((n) => n.rules.push([a, b]), "Separate families " + a + " and " + b);
}
function dropRule(i) {
  change((n) => n.rules.splice(i, 1), "Remove separation rule");
}
function addLate() {
  if (d.people.some((g) => g.family === 81 || (g.id >= 401 && g.id <= 408)))
    return alert("Demo family already present or ID in use.");
  change(
    (n) =>
      n.people.push(
        ...series(8, (i) => ({
          family: 81,
          id: 400 + i,
          name:
            [
              "Radha",
              "Latha",
              "Dinesh",
              "Murugan",
              "Banu",
              "Nithya",
              "Gowri",
              "Raj",
            ][i - 1] + " Ravi",
          access: i === 1,
          warm: i === 1,
        })),
      ),
    "Late arrival · family of eight",
  );
}
function draft() {
  change(
    (n) => (n.closed = [...new Set([...n.closed, 1, 2])]),
    "Cold draught · close T1 and T2",
  );
}
function toggle(id) {
  change(
    (n) =>
      (n.closed = n.closed.includes(id)
        ? n.closed.filter((x) => x !== id)
        : [...n.closed, id]),
    (d.closed.includes(id) ? "Open" : "Close") + " table " + id,
  );
}
function wind() {
  change(
    (n) => (n.gust = !n.gust),
    d.gust ? "Shelter side doors" : "Open side doors",
  );
}
function seating() {
  const heat = tab === "Comfort";
  const tools = heat
    ? btn(d.gust ? "Shelter side doors" : "Open side doors", "wind()") +
      "<span>Relative warmth · simulated 0–100 · minimum 55 for warmth requests</span>"
    : tab === "Live event"
      ? btn("+ Late family of 8", "addLate()") +
        btn("Cold draught · close T1 & T2", "draft()") +
        (d.demo ? btn("Reset demo", "resetDemo()", true) : "")
      : jump("Comfort") + jump("Live event");
  return (
    '<div class="row">' +
    tools +
    '<a class="link" href="' +
    eventPath() +
    '/tour#tour">See in 3D ↑</a></div>' +
    metric() +
    (p.waiting.length
      ? "<article>Waiting · Families " +
        [...new Set(p.waiting.map((g) => g.family))].join(", ") +
        ". Review capacity, access, warmth and separation rules.</article>"
      : "") +
    '<div class="columns"><article><div class="stage">✦　 WEDDING STAGE　 ✦</div><div id="hall">' +
    p.tables
      .map(
        (t) =>
          '<button aria-label="Table ' +
          t.id +
          '" onclick="selectTable(' +
          t.id +
          ')" class="' +
          (focusId === t.id ? "active " : "") +
          (t.closed
            ? "off"
            : heat
              ? t.score < 55
                ? "cool"
                : ""
              : t.access
                ? "access"
                : t.score < 55
                  ? "cool"
                  : "") +
          '" style="' +
          (heat && !t.closed
            ? "background:hsl(" +
              (t.score < 55 ? 200 : 43 - (t.score - 55) * 0.6) +
              " 78% " +
              (89 - t.score * 0.18) +
              "%)"
            : "") +
          '">T' +
          t.id +
          "<small>" +
          (t.closed
            ? "Closed"
            : heat
              ? t.score + "/100"
              : t.guests.length + "/10") +
          "</small></button>",
      )
      .join("") +
    '</div><div class="stage">ENTRANCE</div><div class="key">' +
    (heat
      ? "Blue · cooler than requested　 Amber · suitable warmth. Door simulation affects columns 1, 2 and 11."
      : "Green · wheelchair access　 Gold · warm　 Blue · cooler　 Grey · closed") +
    '</div></article><aside><div class="row"><input type="number" id="find" placeholder="Family number" aria-label="Family number">' +
    btn("Locate", "locate()") +
    '</div><div id="detail"></div>' +
    last() +
    "</aside></div>"
  );
}
function locate() {
  const id = p.map[+$("find").value];
  if (id) selectTable(id);
  else $("detail").textContent = "No assigned table for this family.";
}
function selectTable(id) {
  focusId = id;
  document
    .querySelectorAll("#hall button")
    .forEach((b, i) => b.classList.toggle("active", id === i + 1));
  const t = p.tables[id - 1];
  $("detail").innerHTML =
    "<h3>Table " +
    id +
    "</h3><p>Warmth " +
    t.score +
    "/100 · " +
    (t.access ? "Wheelchair access" : "Standard") +
    "</p>" +
    btn(t.closed ? "Reopen table" : "Close table", "toggle(" + id + ")", true) +
    t.guests
      .map(
        (g, i) =>
          '<p><a href="#studio" onclick="event.preventDefault();pass(' +
          g.id +
          ')">' +
          (i + 1) +
          " · " +
          esc(g.name) +
          " ↗</a><small>Family " +
          g.family +
          (g.access ? " · Wheelchair" : "") +
          (g.warm ? " · Warm" : "") +
          "</small></p>",
      )
      .join("");
  window.refreshVenue?.();
}
function pass(id) {
  guest = id;
  go("Invitations");
}

function render() {
  document.querySelector(".heading label").textContent =
    d.title + "　/　" + venues[d.venue];
  $("title").textContent = tab === "Overview" ? d.title : tab;
  $("tabs").innerHTML = tabs
    .map(
      (t) =>
        '<button class="' +
        (t === tab ? "chosen" : "") +
        '" onclick="go(\'' +
        t +
        "')\">" +
        t +
        "</button>",
    )
    .join("");
  $("app").innerHTML = (
    {
      Overview: overview,
      Venues: venueList,
      Guests: peopleList,
      Relationships: relationships,
      Invitations: invitations,
      "AI planner": chatPage,
      Audit: () =>
        '<article id="audit">Verifying the saved seating plan…</article>',
    }[tab] || seating
  )();
  if ($("audit")) auditView();
  if ($("people")) rows();
  if (tab === "AI planner") bindChat();
  if ($("hall")) selectTable(focusId);
  if ($("fb")) $("fb").selectedIndex = 1;
  window.refreshVenue?.();
}

async function importGuests(file) {
  if (!file) return;
  try {
    if (file.size > 500000) throw Error("Please choose a CSV under 500 KB.");
    const { data, errors } = Papa.parse(await file.text(), {
      header: true,
      skipEmptyLines: "greedy",
      delimiter: ",",
      transformHeader: (key) => key.trim().toLowerCase(),
    });
    if (errors.length || !data.length || data.length > 1000)
      throw Error(
        "Use a comma-separated list of 1–1000 guests. See sample.csv.",
      );
    const ids = new Set();
    const guests = data.map((r, i) => {
      const id = Number(r.id),
        family = Number(r.family),
        name = r.name?.trim();
      if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        id > 999999 ||
        ids.has(id) ||
        !name ||
        name.length > 60 ||
        !Number.isInteger(family) ||
        family < 1 ||
        family > 9999 ||
        ![r.warm, r.access].every((x) => /^(true|false)$/i.test(x))
      )
        throw Error(
          "Check row " +
            (i + 2) +
            ". Use a unique positive ID, name, family number and true/false for access and warm.",
        );
      ids.add(id);
      return {
        id,
        family,
        name,
        access: r.access.toLowerCase() === "true",
        warm: r.warm.toLowerCase() === "true",
      };
    });
    change(
      (n) => {
        n.people = guests;
        n.arrivals = [];
        n.shared = [];
        n.map = {};
        n.rules = [];
      },
      "Replace guests with " +
        guests.length +
        " CSV records and clear separation rules",
    );
    filter = "";
  } catch (e) {
    alert(e.message);
  }
}
