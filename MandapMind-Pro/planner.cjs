// Interpret text into a small set of reviewable constraints. No model executes code.
const { solve } = require("./engine.js");
const phrases = {
  add: "add new arrival arriving late additional arrive",
  close:
    "close block shut unavailable draught affected close tables close table windy cold draught block tables",
  open: "reopen restore open table open tables resume available",
  warm: "warm warmer warmth grandparents chilly near heater warm family keep cosy",
  access: "wheelchair accessible access wheelchair seat mobility",
  apart: "separate apart different conflict avoid together separate families",
  find: "where where where locate find which assigned seat number search",
  arrange:
    "generate optimise optimize arrange seating create plan reseat sort allocate",
  report:
    "summary report status count how many open places left waiting overview",
};
// Multinomial naive Bayes for the small local fallback vocabulary.
const words = (t) => t.toLowerCase().match(/[a-z]+/g) || [];
const vocab = new Set(words(Object.values(phrases).join(" ")));
function classify(s) {
  const tokens = words(s).filter((w) => vocab.has(w));
  if (!tokens.length) return "unknown";
  const scores = Object.entries(phrases)
    .map(([k, text]) => {
      const data = words(text);
      return [
        k,
        tokens.reduce(
          (x, t) =>
            x +
            Math.log(
              (1 + data.filter((w) => w === t).length) /
                (data.length + vocab.size),
            ),
          0,
        ),
      ];
    })
    .sort((a, b) => b[1] - a[1]);
  return scores[0][1] - scores[1][1] > 0.12 ? scores[0][0] : "unknown";
}
function local(s) {
  if (/\b(no|never|not|except|dont|don't|without|unless)\b/i.test(s))
    return [{ type: "unknown", ids: [] }];
  return s
    .split(
      /;|\band\s+(?=close|reopen|keep|separate|make|give|warm|open|seat|place|move)/i,
    )
    .filter((t) => t.trim())
    .map((t) => ({
      type: classify(t),
      ids: (t.match(/\d+/g) || []).map(Number),
    }));
}
const types = [...Object.keys(phrases), "unknown"];
const schema = {
  type: "object",
  properties: {
    actions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: types },
          ids: { type: "array", items: { type: "integer" } },
        },
        required: ["type", "ids"],
        additionalProperties: false,
      },
    },
  },
  required: ["actions"],
  additionalProperties: false,
};
async function ollama(s) {
  const model = process.env.OLLAMA_MODEL || "qwen2.5:3b";
  const response = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      model,
      stream: false,
      format: schema,
      options: { temperature: 0 },
      messages: [
        {
          role: "system",
          content:
            'Translate wedding requests into actions. close/open take table numbers. warm/access take family numbers. apart separates two families. find locates one family. report gives stats. arrange makes a new plan. Return unknown for unsupported or ambiguous requests. Never invent IDs. No guest IDs. Example: close T1 and T2 then keep family 31 warm => {"actions":[{"type":"close","ids":[1,2]},{"type":"warm","ids":[31]}]}',
        },
        { role: "user", content: s },
      ],
    }),
  });
  if (!response.ok) throw Error("Ollama HTTP " + response.status);
  return JSON.parse((await response.json()).message.content).actions;
}
async function strands(text) {
  const path = require("node:path");
  const python = process.env.MM_PYTHON || path.join(__dirname, ".venv",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  const model = process.env.OLLAMA_MODEL || "qwen2.5:0.5b";
  return new Promise((resolve, reject) => {
    const child = require("node:child_process").execFile(
      python, [path.join(__dirname, "strands_agent.py")],
      { timeout: 110000, windowsHide: true, maxBuffer: 256 * 1024 },
      (err, stdout) => {
        if (err) return reject(err);
        try { resolve(JSON.parse(stdout)); } catch (e) { reject(e); }
      });
    child.stdin.on("error", reject);
    child.stdin.end(JSON.stringify({ text, model, schema }));
  });
}
async function ask(event, text, mode = "auto", call = ollama) {
  if (typeof text !== "string" || !text.trim() || text.length > 500)
    throw Error("Use a request of 1–500 characters.");
  let via = "Local classifier",
    actions;
  if (mode === "strands") {
    try {
      actions = await strands(text);
      via = "Strands + Ollama · " + (process.env.OLLAMA_MODEL || "qwen2.5:0.5b");
    } catch {
      return { via: "Strands unavailable", answer:
        "Open Ollama and run setup-strands.cmd. No change made. You can select Local classifier only." };
    }
  } else if (mode === "aws") {
    try {
      actions = await bedrock(text);
      via = "Amazon Bedrock";
    } catch {
      return {
        via: "Bedrock unavailable",
        answer:
          "Check AWS CLI, region, model permission and response. No change made.",
      };
    }
  } else if (mode !== "local") {
    try {
      actions = await call(text);
      via = "Ollama · " + (process.env.OLLAMA_MODEL || "qwen2.5:3b");
    } catch {
      via = "Ollama unavailable · local classifier";
      actions = local(text);
    }
  } else actions = local(text);
  const d = structuredClone(event),
    p = solve(d),
    labels = [],
    families = new Set(d.people.map((g) => g.family));
  const reply = (answer) => ({ answer, via });
  const unclear = () =>
    reply(
      "Please use explicit numbers, for example “Keep family 33 warm” or “Close tables 1 and 2”. Try one instruction at a time.",
    );
  if (!Array.isArray(actions) || !actions.length || actions.length > 8)
    return unclear();
  if (
    /\b(except|never|not|without|unless|don.t)\b/i.test(text) &&
    actions.some((a) => a?.type !== "report")
  )
    return unclear();
  const nums = (text.match(/\d+/g) || []).map(Number);
  if (
    actions
      .flatMap((a) => a?.ids || [])
      .sort()
      .join() !== nums.sort().join()
  )
    return unclear();
  for (const action of actions) {
    const { type, ids } = action || {};
    if (
      !types.includes(type) ||
      !Array.isArray(ids) ||
      !ids.every(Number.isSafeInteger)
    )
      return unclear();
    if (type === "report" && actions.length === 1)
      return reply(
        p.seated +
          " seated, " +
          p.waiting.length +
          " waiting, " +
          p.open +
          " open places. " +
          d.closed.length +
          " tables closed.",
      );
    if (type === "arrange" && !ids.length) {
      d.map = {};
      labels.push(
        "Rebuild the plan using capacity, family, warmth and accessibility rules",
      );
      continue;
    }
    if (!ids.length) return unclear();
    if (type === "add") {
      if (
        ids.length !== 1 ||
        ids[0] < 1 ||
        ids[0] > 10 ||
        d.people.length + ids[0] > 1000
      )
        return reply("Specify one family size from 1 to 10.");
      const f = Math.max(0, ...families) + 1,
        base = Math.max(0, ...d.people.map((g) => g.id));
      if (f > 9999 || base + ids[0] > 999999)
        return reply("Use the Guests page to assign IDs manually.");
      families.add(f);
      for (let i = 1; i <= ids[0]; i++)
        d.people.push({
          name: "Arrival " + f + " / " + i,
          id: base + i,
          family: f,
          access: false,
          warm: false,
        });
      d.shared.push(f);
      labels.push(
        "Add family " +
          f +
          " with " +
          ids[0] +
          " placeholder names and a shared pass. Confirm individual needs in Guests",
      );
      continue;
    }
    if (/\bguests?\b/i.test(text) && !actions.some((a) => a.type === "add"))
      return unclear();
    if (["close", "open"].includes(type)) {
      if (ids.some((id) => id < 1 || id > 44))
        return reply("Use table numbers 1–44.");
      d.closed =
        type === "close"
          ? [...new Set([...d.closed, ...ids])]
          : d.closed.filter((id) => !ids.includes(id));
      labels.push(
        (type === "close" ? "Close" : "Reopen") + " tables " + ids.join(", "),
      );
      continue;
    }
    if (!ids.every((id) => families.has(id)))
      return reply("One or more family numbers are missing from this event.");
    if (type === "find" && actions.length === 1 && ids.length === 1) {
      const t = p.tables[p.map[ids[0]] - 1];
      return reply(
        "Family " +
          ids[0] +
          (t
            ? " is at table " +
              t.id +
              ". Warmth " +
              t.score +
              "/100. " +
              (t.access ? "Wheelchair access available." : "Standard table.")
            : " is waiting."),
      );
    }
    if (type === "apart" && ids.length === 2 && ids[0] !== ids[1]) {
      if (!d.rules.some((r) => r.includes(ids[0]) && r.includes(ids[1])))
        d.rules.push(ids);
      labels.push("Separate families " + ids.join(" and "));
      continue;
    }
    if (["warm", "access"].includes(type)) {
      d.people.forEach((g) => {
        if (ids.includes(g.family)) g[type] = true;
      });
      labels.push(
        "Require " +
          (type === "warm" ? "warmth" : "wheelchair access") +
          " for families " +
          ids.join(", "),
      );
      continue;
    }
    return unclear();
  }
  const result = solve(d);
  result.changes = [];
  for (const [f, to] of Object.entries(result.map)) {
    const from = p.map[f];
    if (from && from !== to)
      result.changes.push({
        family: +f,
        from,
        to,
        count: d.people.filter((g) => g.family === +f).length,
      });
  }
  result.moved = result.changes.reduce((n, m) => n + m.count, 0);
  d.map = result.map;
  return { via, answer: labels.join(". "), next: d, proposal: result };
}
module.exports = { ask, local };

async function bedrock(text) {
  const input = {
    modelId: process.env.BEDROCK_MODEL_ID || "amazon.nova-lite-v1:0",
    messages: [
      {
        role: "user",
        content: [
          {
            text:
              "Translate this wedding request to JSON only using this schema: " +
              JSON.stringify(schema) +
              '. close and open refer to table numbers, warm/access/apart/find to family numbers, arrange/report take no numbers. add takes one family size from 1 to 10. No invented numbers. Unsupported requests: unknown. Example {"actions":[{"type":"close","ids":[1,2]}]}. Request: ' +
              text,
          },
        ],
      },
    ],
    inferenceConfig: { temperature: 0, maxTokens: 320 },
  };
  if (process.env.MM_TABLE) {
    const {
      BedrockRuntimeClient,
      ConverseCommand,
    } = require("@aws-sdk/client-bedrock-runtime");
    const response = await new BedrockRuntimeClient({ maxAttempts: 1 }).send(
      new ConverseCommand(input),
      { abortSignal: AbortSignal.timeout(19000) },
    );
    const raw = response.output.message.content.find((x) => x.text).text;
    return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1))
      .actions;
  }
  const exec = require("node:util").promisify(
    require("node:child_process").execFile,
  );
  const { stdout } = await exec(
    "aws",
    [
      "bedrock-runtime",
      "converse",
      "--cli-input-json",
      JSON.stringify(input),
      "--region",
      process.env.AWS_REGION || "ap-south-1",
      "--output",
      "json",
      "--no-cli-pager",
    ],
    { timeout: 35000, windowsHide: true },
  );
  const response = JSON.parse(stdout).output.message.content.find(
    (x) => x.text,
  ).text;
  return JSON.parse(
    response.slice(response.indexOf("{"), response.lastIndexOf("}") + 1),
  ).actions;
}
