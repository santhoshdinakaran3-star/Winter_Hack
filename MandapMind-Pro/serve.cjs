const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { sample, solve } = require("./engine.js"),
  { ask } = require("./planner.cjs");
const port = Number(process.env.PORT || 5173),
  host = "127.0.0.1:" + port;
const dir = process.env.MM_STORE || path.join(__dirname, "data");
fs.mkdirSync(dir, { recursive: true });
const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};
const id = () => crypto.randomBytes(8).toString("hex");
function filename(key) {
  if (!/^[a-f0-9]{16}$/.test(key)) fail("Invalid event");
  return path.join(dir, key + ".json");
}
function read(key) {
  const f = filename(key);
  if (!fs.existsSync(f)) fail("Event missing", 404);
  return JSON.parse(fs.readFileSync(f, "utf8"));
}
const { check, build } = require("./events.cjs");
const { observe } = require("./telemetry.cjs");
function write(d, prev) {
  check(d);
  require("./events.cjs").reconcile(d, prev);
  const file = filename(d.id);
  d.version++;
  d.updated = new Date().toISOString();
  fs.writeFileSync(file + ".tmp", JSON.stringify(d), { mode: 0o600 });
  fs.renameSync(file + ".tmp", file);
  observe({ ...solve(d), moved: d.last?.moved || 0 });
  return d;
}
function create(body) {
  return write(build(body));
}
const list = () =>
  fs
    .readdirSync(dir)
    .filter((f) => /^[a-f0-9]{16}\.json$/.test(f))
    .map((f) => read(f.slice(0, 16)));
if (!list().length)
  create({
    demo: true,
    title: "Meera & Arjun",
    place: "Chennai",
    date: "2026-12-27T18:00",
    venue: 0,
  });
const server = http.createServer(async (req, res) => {
  function send(data, status = 200) {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  }
  try {
    if (req.headers.host !== host && req.headers.host !== "localhost:" + port)
      fail("Use the local URL", 403);
    const url = req.url.split("?")[0],
      method = req.method;
    if (!url.startsWith("/api/")) {
      let f = url.slice(1);
      if (!f || /^events(\/new|\/[a-f0-9]{16}(\/[a-z-]+)?)?$/.test(f))
        f = "index.html";
      if (
        method !== "GET" ||
        !/^(index.html|app\.js|manager\.js|engine\.js|style\.css|scene\.js|stage\.webp|sample\.csv|venue[012]\.jpg|vendor\/[\w.-]+\.(js|ttf))$/.test(
          f,
        ) ||
        !fs.existsSync(path.join(__dirname, f))
      )
        fail("Page not found", 404);
      const mime = {
        html: "text/html",
        js: "text/javascript",
        css: "text/css",
        webp: "image/webp",
        jpg: "image/jpeg",
        ttf: "font/ttf",
        csv: "text/csv",
      };
      res.writeHead(200, {
        "Content-Type": mime[f.split(".").pop()],
        "X-Content-Type-Options": "nosniff",
      });
      return fs.createReadStream(path.join(__dirname, f)).pipe(res);
    }
    let b = {};
    if (method !== "GET") {
      if (
        req.headers.origin !== "http://" + req.headers.host ||
        req.headers["content-type"] !== "application/json"
      )
        fail("Same-origin requests only", 403);
      let str = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        str += part;
        if (str.length > 600000) fail("Request too large", 413);
      }
      try {
        b = JSON.parse(str);
      } catch {
        fail("Invalid JSON");
      }
    }
    if (url === "/api/events") {
      if (method === "POST") return send(create(b), 201);
      if (method === "GET")
        return send(
          list()
            .map(({ id, title, date, place, venue, people, arrivals }) => ({
              id,
              title,
              date,
              place,
              venue,
              count: people.length,
              checked: arrivals.length,
            }))
            .sort((a, b) => a.date.localeCompare(b.date)),
        );
    }
    const match = url.match(
      /^\/api\/events\/([a-f0-9]{16})(\/(?:chat|audit))?$/,
    );
    if (!match) fail("Unknown route", 404);
    const current = read(match[1]);
    if (match[2] === "/audit") {
      if (method !== "GET") fail("GET only", 405);
      return send(require("./telemetry.cjs").audit(current));
    }
    if (method === "GET") return send(current);
    if (b.version !== current.version)
      fail("Another tab changed this wedding. Reload before continuing.", 409);
    if (method === "POST" && match[2]) {
      const result = await ask(current, b.text, b.mode);
      if (read(match[1]).version !== current.version)
        fail("Wedding changed. Reload and try again.", 409);
      if (result.proposal) observe(result.proposal, "Preview");
      return send(result);
    }
    if (method === "PUT" && !match[2])
      return send(
        write({ ...b, id: current.id, version: current.version }, current),
      );
    fail("Method unavailable", 405);
  } catch (e) {
    send(
      {
        error: e.status
          ? e.message
          : "Could not complete request. Check event data or storage.",
      },
      e.status || 500,
    );
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("MandapMind • http://" + host + "/events"),
);
