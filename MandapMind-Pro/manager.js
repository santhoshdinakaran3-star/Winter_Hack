const descs = [
  "A floral mandap, circular stage and twin crimson aisles.",
  "An open garden with a jasmine swing, tree-lined edges and curved rows.",
  "Twin thrones under the moon, stepped towers and rectangular tables.",
];
const eventPath = () => "/events/" + d.id;
const slug = (t) => t.toLowerCase().replaceAll(" ", "-");
const goAI = () => go("AI planner");
async function api(url, method = "GET", body) {
  const r = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const out = await r.json();
  if (!r.ok) throw Error(out.error || "Request failed");
  return out;
}
function mixDemo(n) {
  n.shared = series(60, (i) => i);
  for (const g of n.people) if (g.id > 300) g.family = 100 + g.id;
}
function setupNav() {
  document.querySelector(".brand").href = "/events";
  const nav = document.querySelector("nav");
  nav.innerHTML =
    '<a href="/">Home</a><a href="/events">All events</a><a href="/events/new">Create event</a>';
  const button = document.querySelector("header .btn");
  button.href = "/events";
  button.textContent = "My weddings ↗";
}
function workspace(title, sub) {
  $("home").hidden = true;
  document.body.className = "workspace";
  $("title").textContent = title;
  document.querySelector(".heading label").textContent = sub;
  $("save").innerHTML = '<a class="btn" href="/events/new">＋ Create event</a>';
}
async function dashboard() {
  workspace("Your weddings", "EVENT PORTFOLIO");
  const all = await api("/api/events");
  $("app").innerHTML =
    '<div class="deck listings">' +
    all
      .map(
        (v) =>
          '<article><img class="art" alt="" src="/venue' +
          v.venue +
          '.jpg"><p><label>' +
          esc(v.date.replace("T", "　")) +
          "</label></p><h3>" +
          esc(v.title) +
          "</h3><p>" +
          esc(v.place) +
          " · " +
          venues[v.venue] +
          "</p><p>" +
          v.checked +
          " / " +
          v.count +
          ' checked in</p><a class="btn" href="/events/' +
          v.id +
          '">Open wedding →</a></article>',
      )
      .join("") +
    "</div>";
}
function newPage() {
  workspace("Create a wedding", "EVENT PORTFOLIO　 /　 NEW WEDDING");
  $("save").innerHTML = '<a href="/events">← Back to weddings</a>';
  $("app").innerHTML =
    '<form id="newForm"><article class="fields"><div>Wedding name<input name="title" placeholder="Kavya & Arun" maxlength="60" required></div><div>Date & time (local)<input name="date" type="datetime-local" required></div><div>Venue address<input name="place" placeholder="Hall name, city" maxlength="100" required></div></article><h3>Choose a reception</h3><div class="deck">' +
    venues
      .map(
        (v, i) =>
          '<article><label class="choice"><img src="/venue' +
          i +
          '.jpg" class="art" alt=""><input type="radio" name="venue" value="' +
          i +
          '" ' +
          (!i ? "checked" : "") +
          "> " +
          v +
          "</label><p>" +
          descs[i] +
          "</p></article>",
      )
      .join("") +
    '</div><article><p>Guest list</p><select name="start"><option value="empty">Start empty · Add guests or upload a CSV</option><option value="demo">400 demo guests · 60 family passes + 100 individual passes</option></select> <button>Create wedding →</button></article></form>';
  $("newForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    e.target.querySelector("button").disabled = true;
    try {
      const v = await api("/api/events", "POST", {
        ...f,
        title: f.title.trim(),
        venue: +f.venue,
        demo: f.start === "demo",
      });
      location.href = "/events/" + v.id;
    } catch (err) {
      alert(err.message);
      e.target.querySelector("button").disabled = false;
    }
  };
}
function passes() {
  const by = new Map();
  for (const g of d.people) {
    const k = d.shared.includes(g.family) ? "F" + g.family : "G" + g.id;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(g);
  }
  return by;
}
function invitations() {
  const g = d.people.find((x) => x.id === guest) || d.people[0];
  if (!g)
    return (
      "<article>Add your guest list to issue passes. " +
      jump("Guests") +
      "</article>"
    );
  guest = g.id;
  const all = passes(),
    family = d.people.filter((x) => x.family === g.family),
    group = d.shared.includes(g.family),
    key = group ? "F" + g.family : "G" + guest,
    members = all.get(key);
  const qr = qrcode(0, "M"),
    code = "MM-" + d.id + "-" + key;
  qr.addData(code);
  qr.make();
  return (
    '<div class="row"><select aria-label="Guest" onchange="pass(+this.value)">' +
    d.people
      .map(
        (x) =>
          '<option value="' +
          x.id +
          '" ' +
          (x.id === guest ? "selected" : "") +
          ">" +
          x.id +
          " · " +
          esc(x.name) +
          " / F" +
          x.family +
          "</option>",
      )
      .join("") +
    "</select>" +
    btn("Print pass", "print()") +
    (family.length > 1
      ? btn(
          group ? "Split into individual passes" : "Combine family on one pass",
          "combine(" + g.family + ")",
          true,
        )
      : "") +
    '</div><div class="passlayout"><article class="pass"><label>✦　 ' +
    (group ? "FAMILY" : "INDIVIDUAL") +
    " PASS　 ✦</label><h2>" +
    esc(d.title) +
    "</h2>" +
    esc(d.date.replace("T", " · ")) +
    "<p>" +
    esc(d.place) +
    " · " +
    venues[d.venue] +
    "</p><hr><b>" +
    key +
    "　 /　 " +
    members.length +
    " guest" +
    (members.length === 1 ? "" : "s") +
    "</b>" +
    members.map((x) => "<p>" + esc(x.name) + "　" + seat(x) + "</p>").join("") +
    qr.createImgTag(5, 20, "Pass code") +
    "<small>" +
    code +
    "</small></article><article><label>ARRIVALS</label><h3>" +
    d.arrivals.length +
    " of " +
    d.people.length +
    " checked in</h3>" +
    [...all.keys()].filter((k) => k[0] === "F").length +
    " family passes · " +
    [...all.keys()].filter((k) => k[0] === "G").length +
    ' individual passes<form id="lookup" onsubmit="lookupPass(event)"><input placeholder="Scan or paste MM-… code" required aria-label="Pass code"><button>Find</button></form>' +
    members
      .map(
        (x) =>
          '<div class="row">' +
          esc(x.name) +
          btn(
            d.arrivals.includes(x.id) ? "Undo arrival" : "Check in",
            "arrival(" + x.id + ")",
            d.arrivals.includes(x.id),
          ) +
          "</div>",
      )
      .join("") +
    '<p class="muted">QR contains only an event and pass code. Use a scanner or paste its text to look up current seating here.</p></article></div>'
  );
}
function lookupPass(e) {
  e.preventDefault();
  const code = e.target.querySelector("input").value.trim(),
    prefix = "MM-" + d.id + "-";
  const members =
    code.startsWith(prefix) && passes().get(code.slice(prefix.length));
  if (!members) return alert("Pass not found for this wedding.");
  pass(members[0].id);
}
async function arrival(id) {
  d.arrivals = d.arrivals.includes(id)
    ? d.arrivals.filter((x) => x !== id)
    : [...d.arrivals, id];
  undo = null;
  await save();
  render();
}
async function combine(id) {
  d.shared = d.shared.includes(id)
    ? d.shared.filter((x) => x !== id)
    : [...d.shared, id];
  undo = null;
  await save();
  render();
}
const prompts = [
  "Generate seating plan",
  "Add a late family of 8",
  "Close tables 1 and 2",
  "Keep family 42 warm",
  "Separate families 4 and 5",
  "Where is family 21?",
  "How many seats are left?",
];
let chat = [],
  draftPlan = null,
  mode = location.protocol === "https:" ? "local" : "auto";
function chatPage() {
  return (
    '<div class="columns"><article><label>MANDAPMIND　 /　 SEATING ASSISTANT</label><h3>What changed at the wedding?</h3><div id="thread" aria-live="polite">' +
    chat
      .map(
        (x) => '<p class="bubble">' + esc(x.q) + "</p><p>" + esc(x.a) + "</p>",
      )
      .join("") +
    '</div><form id="talk"><input id="question" placeholder="Keep family 42 warm" required maxlength="500" autocomplete="off"><button>Send</button></form><div id="offer"></div><div class="row">' +
    prompts.map((t, i) => btn(t, "suggest(" + i + ")", true)).join("") +
    '</div></article><aside><label>INTERPRETER</label><p><select onchange="mode=this.value">' +
    [
      ...(location.protocol === "https:"
        ? []
        : [["auto", "Ollama + local fallback"], ["strands", "Strands + Ollama · local AI"]]),
      ["local", "Local classifier only"],
      ["aws", "AWS Bedrock · paid usage"],
    ]
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (mode === k ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></p>Use table numbers or family IDs. Only your message is sent to the selected model. Leave names out. The solver checks each proposal before approval." +
    last() +
    "</aside></div>"
  );
}
function suggest(i) {
  $("question").value = prompts[i];
  $("talk").requestSubmit();
}
function bindChat() {
  const form = $("talk");
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (form.dataset.busy) return;
    const q = $("question").value.trim(),
      version = d.version;
    form.dataset.busy = "1";
    $("offer").textContent = "Checking your request…";
    try {
      const res = await api("/api/events/" + d.id + "/chat", "POST", {
        version,
        text: q,
        mode,
      });
      if (form !== $("talk") || d.version !== version) return;
      chat.push({ q, a: res.via + " · " + res.answer });
      render();
      if (res.proposal) {
        draftPlan = { ...res, version };
        $("offer").innerHTML =
          metric(res.proposal) + btn("Review proposal", "reviewAI()");
      }
      $("thread").scrollTop = $("thread").scrollHeight;
    } catch (err) {
      if (form === $("talk")) $("offer").textContent = err.message;
    } finally {
      delete form.dataset.busy;
    }
  };
}
function reviewAI() {
  if (!draftPlan || draftPlan.version !== d.version) return;
  const { next, answer, proposal } = draftPlan;
  pending = { next, reason: answer, proposal };
  modal(
    "<label>AI · REVIEW ONLY</label><h3>" +
      esc(answer) +
      "</h3>" +
      metric(proposal) +
      moves(proposal) +
      (proposal.waiting.length
        ? "<p>Waiting families: " +
          [...new Set(proposal.waiting.map((g) => g.family))].join(", ") +
          "</p>"
        : "") +
      '<div class="row">' +
      btn("Apply changes", "approve()") +
      btn("Cancel", "closeModal()", true) +
      "</div>",
  );
}
async function start() {
  setupNav();
  const [, base, key, screen] = location.pathname.split("/");
  if (!base) {
    window.pickTable = () => (location.href = "/events");

    $("studio").hidden = true;
    document
      .querySelectorAll('a[href="#studio"]')
      .forEach((a) => (a.href = "/events"));
    launchVenue();
    return;
  }
  if (!key) return dashboard();
  if (key === "new") return newPage();
  d = await api("/api/events/" + key);
  calculate(false);
  document.title = d.title + " · MandapMind";
  document.querySelector("header .btn").href = eventPath() + "/ai-planner";
  document.querySelector("header .btn").textContent = "✦ AI planner";
  document.querySelector(".heading label").textContent =
    d.title + "　/　" + venues[d.venue];
  $("save").textContent = "Saved · version " + d.version;
  if (screen === "tour") {
    $("studio").hidden = true;
    document
      .querySelectorAll('a[href="#studio"]')
      .forEach((a) => (a.href = eventPath() + "/seating"));
    document.querySelector("#tour label").textContent =
      venues[d.venue] + " · Select a tabletop";
    document.querySelector(".hero h1").textContent = venues[d.venue];
    document.querySelector(".hero p").textContent = d.title + " · " + d.place;
    $("home").style.setProperty("--preview", "url(/venue" + d.venue + ".jpg)");
    launchVenue();
    return;
  }
  $("home").hidden = true;
  document.body.className = "workspace";
  tab = tabs.find((t) => slug(t) === screen) || "Overview";
  render();
}
onpopstate = () => {
  if (location.pathname !== activePage) location.reload();
};
let activePage = location.pathname;
start().catch((e) => {
  $("home").hidden = true;
  $("studio").hidden = false;
  $("app").textContent =
    e.message + " · Start the server and reopen http://127.0.0.1:5173/events";
});
async function auditView() {
  const area = $("audit");
  try {
    const a = await api("/api/events/" + d.id + "/audit"),
      m = a.metrics;
    const errors = Object.values(a.checks).reduce((s, n) => s + n, 0);
    area.innerHTML =
      "<label>RECEPTION READINESS　 /　 VERSION " +
      a.version +
      "</label><h3>" +
      (a.version !== d.version
        ? "Refresh to see newer edits"
        : errors || m.GuestsWaiting
          ? "Review before admitting guests"
          : "All listed guests have a valid table") +
      "</h3><p>" +
      esc(a.provider) +
      ' · Rechecked on the server</p><div class="metrics">' +
      [
        ["Seated", m.GuestsSeated],
        ["Waiting", m.GuestsWaiting],
        ["Moved", m.GuestsMoved],
        ["Spare", m.PlacesOpen],
      ]
        .map(
          ([k, v]) => "<article>" + k + "<strong>" + v + "</strong></article>",
        )
        .join("") +
      "</div><p>Violations · " +
      Object.entries(a.checks)
        .map(([k, v]) => k + " " + v)
        .join("　 /　 ") +
      '</p><hr><h3>AWS Lambda Powertools</h3><p>These counts come from the saved plan. The server emits them in CloudWatch Embedded Metric Format. Local runs write to the terminal.</p><details><summary>View generated metrics</summary><pre style="overflow:auto">' +
      esc(JSON.stringify(m, null, 2)) +
      "</pre></details>";
  } catch (err) {
    area.textContent = err.message;
  }
}
