const { ask } = require("./planner.cjs"),
  assert = require("node:assert/strict"),
  { spawn } = require("node:child_process"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const store = fs.mkdtempSync(path.join(os.tmpdir(), "mm-test-"));
const port = 21000 + Math.floor(15000 * Math.random()),
  base = "http://127.0.0.1:" + port;
let proc;
function launch() {
  proc = spawn(process.execPath, ["serve.cjs"], {
    env: { ...process.env, MM_STORE: store, PORT: String(port) },
  });
  return new Promise((ok, no) => {
    proc.stdout.once("data", ok);
    proc.stderr.once("data", (e) => no(Error(e.toString())));
  });
}
function stop() {
  return new Promise((done) => {
    proc.once("exit", done);
    proc.kill();
  });
}
async function req(route = "", method = "GET", data, status = 200) {
  const r = await fetch(base + "/api/events" + route, {
    headers: { origin: base, "content-type": "application/json" },
    method,
    body: JSON.stringify(data),
  });
  assert.equal(r.status, status);
  return r.json();
}
(async () => {
  try {
    await launch();
    const a = (await req())[0],
      one = "/" + a.id,
      d = await req(one);
    assert.equal(d.shared.length, 60);
    assert.equal(
      d.people.filter((g) => !d.shared.includes(g.family)).length,
      100,
    );
    const b = await req(
      "",
      "POST",
      {
        date: "2027-02-19T19:00",
        title: "Second",
        place: "City",
        venue: 2,
        demo: false,
      },
      201,
    );
    assert.equal(b.people.length, 0);
    const chat = (ev, text) =>
      req(one + "/chat", "POST", { text, mode: "local", version: ev.version });
    const late = await chat(d, "Add a late family of 8");
    assert.equal(late.proposal.seated, 408);
    assert.equal((await req(one)).people.length, 400);
    const newer = await req(one, "PUT", late.next);
    assert.equal(newer.shared.length, 61);
    await req(one, "PUT", d, 409);
    const x = await chat(newer, "Close tables 1 and 2");
    assert.equal(x.proposal.moved, 20);
    assert.equal(x.proposal.waiting.length, 0);
    assert.equal((await chat(newer, "Close table 900")).next, undefined);
    assert.equal(
      (await chat(newer, "Keep family 42 warm")).next.people.find(
        (g) => g.family === 42,
      ).warm,
      true,
    );
    assert.equal(
      (await chat(newer, "Separate families 4 and 5")).next.rules.length,
      2,
    );
    const orig = global.fetch;
    try {
      global.fetch = async (url, options) => {
        assert.equal(url, "http://127.0.0.1:11434/api/chat");
        assert(!options.body.includes(d.people[0].name));
        return Response.json({
          message: {
            content: JSON.stringify({
              actions: [{ type: "close", ids: [1, 2] }],
            }),
          },
        });
      };
      assert.equal((await ask(d, "Close tables 1 and 2")).proposal.moved, 20);
      assert.equal((await ask(d, "Close table 6")).next, undefined);
    } finally {
      global.fetch = orig;
    }
    await stop();
    await launch();
    assert.equal((await req(one)).people.length, 408);
    assert.equal((await req("/" + b.id)).people.length, 0);
    console.log(
      "PASS: mixed passes, event isolation, persistence, stale writes, preview, classifier, constraint validation and simulated Ollama HTTP contract",
    );
  } finally {
    if (proc?.exitCode === null && !proc.killed) await stop();
    fs.rmSync(store, { recursive: true, force: true });
  }
})();
