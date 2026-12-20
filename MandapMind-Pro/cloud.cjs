const { check, build, fail } = require("./events.cjs");
const { ask } = require("./planner.cjs");
const { solve } = require("./engine.js");
const { observe } = require("./telemetry.cjs");
const fs = require("node:fs"),
  crypto = require("node:crypto");
const json = (value, statusCode = 200) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(value),
});
function dynamo() {
  const {
    DynamoDBClient,
    GetItemCommand,
    PutItemCommand,
    ScanCommand,
  } = require("@aws-sdk/client-dynamodb");
  const db = new DynamoDBClient({}),
    TableName = process.env.MM_TABLE;
  return {
    async list() {
      const items = [];
      let ExclusiveStartKey;
      do {
        const page = await db.send(
          new ScanCommand({
            TableName,
            ExclusiveStartKey,
            ConsistentRead: true,
            ProjectionExpression: "summary",
          }),
        );
        items.push(...page.Items.map((x) => JSON.parse(x.summary.S)));
        ExclusiveStartKey = page.LastEvaluatedKey;
      } while (ExclusiveStartKey);
      return items.sort((a, b) => a.date.localeCompare(b.date));
    },
    async get(id) {
      const { Item } = await db.send(
        new GetItemCommand({
          TableName,
          Key: { id: { S: id } },
          ConsistentRead: true,
        }),
      );
      return Item && JSON.parse(Item.payload.S);
    },
    async put(d, expected) {
      const { id, title, place, date, venue, people, arrivals } = d;
      const summary = {
        id,
        title,
        place,
        date,
        venue,
        count: people.length,
        checked: arrivals.length,
      };
      const payload = JSON.stringify(d);
      if (Buffer.byteLength(payload) > 370000)
        fail("Wedding exceeds storage limit", 413);
      await db.send(
        new PutItemCommand({
          TableName,
          Item: {
            id: { S: id },
            revision: { N: String(d.version) },
            summary: { S: JSON.stringify(summary) },
            payload: { S: payload },
          },
          ConditionExpression: expected
            ? "#rev = :expected"
            : "attribute_not_exists(id)",
          ...(expected
            ? {
                ExpressionAttributeNames: { "#rev": "revision" },
                ExpressionAttributeValues: {
                  ":expected": { N: String(expected) },
                },
              }
            : {}),
        }),
      );
    },
  };
}
function handlerFor(store, hash) {
  return async (req) => {
    try {
      const headers = req.headers || {},
        auth = headers.authorization || "";
      const token = auth.startsWith("Basic ")
        ? Buffer.from(auth.slice(6), "base64").toString()
        : "";
      if (
        !hash ||
        !token.startsWith("manager:") ||
        !crypto.timingSafeEqual(
          crypto.createHash("sha256").update(token.slice(8)).digest(),
          Buffer.from(hash, "hex"),
        )
      ) {
        return {
          statusCode: 401,
          headers: {
            "www-authenticate": 'Basic realm="MandapMind", charset="UTF-8"',
            "cache-control": "no-store",
          },
          body: "Sign in as manager.",
        };
      }
      const route = req.rawPath,
        method = req.requestContext.http.method;
      if (!route.startsWith("/api/")) {
        let name = route.slice(1);
        if (!name || /^events(\/new|\/[a-f0-9]{16}(\/[a-z-]+)?)?$/.test(name))
          name = "index.html";
        if (
          method !== "GET" ||
          !/^(index\.html|(?:app|scene|engine|manager)\.js|style\.css|stage\.webp|sample\.csv|venue[012]\.jpg|vendor\/[\w.-]+\.(js|ttf))$/.test(
            name,
          ) ||
          !fs.existsSync(name)
        )
          fail("Not found", 404);
        const mime = {
          js: "text/javascript",
          css: "text/css",
          html: "text/html; charset=utf-8",
          jpg: "image/jpeg",
          webp: "image/webp",
          csv: "text/csv",
          ttf: "font/ttf",
        };
        return {
          statusCode: 200,
          headers: {
            "content-type": mime[name.split(".").pop()],
            "cache-control":
              name === "index.html" ? "no-store" : "private, max-age=600",
            "x-content-type-options": "nosniff",
            "x-frame-options": "DENY",
          },
          body: fs.readFileSync(name).toString("base64"),
          isBase64Encoded: true,
        };
      }
      let b = {};
      if (method !== "GET") {
        if (
          headers.origin !== "https://" + req.requestContext.domainName ||
          headers["content-type"] !== "application/json"
        )
          fail("Invalid origin", 403);
        if (!req.body || req.body.length > 600000)
          fail("Invalid request size", 413);
        try {
          b = JSON.parse(req.body);
        } catch {
          fail("Invalid JSON");
        }
      }
      async function save(d, status = 200, prev) {
        check(d);
        require("./events.cjs").reconcile(d, prev);
        const expected = d.version;
        d.version++;
        d.updated = new Date().toISOString();
        await store.put(d, expected);
        observe({ ...solve(d), moved: d.last?.moved || 0 });
        return json(d, status);
      }
      if (route === "/api/events") {
        if (method === "GET") return json(await store.list());
        if (method === "POST") return await save(build(b), 201);
      }
      const m = route.match(
        /^\/api\/events\/([a-f0-9]{16})(\/(?:chat|audit))?$/,
      );
      if (!m) fail("Unknown route", 404);
      const d = await store.get(m[1]);
      if (!d) fail("Wedding missing", 404);
      if (m[2] === "/audit") {
        if (method !== "GET") fail("GET only", 405);
        return json(require("./telemetry.cjs").audit(d));
      }
      if (method === "GET") return json(d);
      if (b.version !== d.version) fail("Stale plan. Reload to continue.", 409);
      if (method === "PUT" && !m[2])
        return await save({ ...b, id: d.id, version: d.version }, 200, d);
      if (method === "POST" && m[2]) {
        const result = await ask(d, b.text, b.mode === "aws" ? "aws" : "local");
        if (result.proposal) observe(result.proposal, "Preview");
        return json(result);
      }
      fail("Unsupported method", 405);
    } catch (e) {
      if (e.name === "ConditionalCheckFailedException")
        return json({ error: "Another manager saved a newer version." }, 409);
      if (!e.status) console.error(e.name);
      return json(
        { error: e.status ? e.message : "Unable to process this wedding." },
        e.status || 500,
      );
    }
  };
}
let handler;
exports.handler = (event) =>
  (handler ??= handlerFor(dynamo(), process.env.MM_HASH))(event);
exports.handlerFor = handlerFor;
