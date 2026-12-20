const assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const { handlerFor } = require("./cloud.cjs");
const m = new Map();
const api = handlerFor(
  {
    list: async () => Array.from(m.values()),
    get: async (id) => m.get(id),
    put: async (d, v) => {
      assert.equal(m.get(d.id)?.version || 0, v);
      m.set(d.id, d);
    },
  },
  crypto.createHash("sha256").update("testing").digest("hex"),
);
function http(rawPath, method = "GET", body = {}, auth = true) {
  const headers = {
    "content-type": "application/json",
    origin: "https://mock.test",
  };
  if (auth)
    headers.authorization =
      "Basic " + Buffer.from("manager:testing").toString("base64");
  return api({
    rawPath,
    headers,
    requestContext: { domainName: "mock.test", http: { method } },
    body: JSON.stringify(body),
  });
}
(async () => {
  assert.equal((await http("/events", "GET", {}, false)).statusCode, 401);
  assert.equal((await http("/events/new")).statusCode, 200);
  assert.equal((await http("/cloud.cjs")).statusCode, 404);
  assert.equal((await http("/vendor/three.js")).isBase64Encoded, true);
  const first = await http("/api/events", "POST", {
    demo: true,
    title: "Wedding",
    venue: 1,
    date: "2026-12-27T15:45",
    place: "Madurai",
  });
  assert.equal(first.statusCode, 201);
  const event = JSON.parse(first.body),
    url = "/api/events/" + event.id;
  const plan = JSON.parse(
    (
      await http(url + "/chat", "POST", {
        text: "Close tables 1 and 2",
        mode: "local",
        version: 1,
      })
    ).body,
  );
  assert.equal(plan.proposal.moved, 20);
  assert.equal((await http(url, "PUT", plan.next)).statusCode, 200);
  const report = JSON.parse((await http(url + "/audit")).body);
  assert.equal(report.metrics.GuestsMoved, 20);
  assert.equal(report.checks.capacity, 0);
  assert.equal((await http(url, "PUT", plan.next)).statusCode, 409);
  assert.equal(JSON.parse((await http(url)).body).version, 2);
  console.log(
    "PASS: Lambda adapter with in-memory test store, sign-in, route protection, seating, stale writes",
  );
})();
