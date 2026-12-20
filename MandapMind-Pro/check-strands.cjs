const assert = require("node:assert/strict");
const {ask} = require("./planner.cjs");
const {sample, solve} = require("./engine.js");

async function run() {
  const state = sample();
  state.map = solve(state).map;
  const before = structuredClone(state);
  const reply = await ask(state, "Close tables 1 and 2", "strands");
  console.log(reply.via, reply.answer);
  assert.match(reply.via, /^Strands \+ Ollama · /);
  assert.deepEqual(reply.next?.closed, [1, 2]);
  assert.equal(reply.proposal.moved, 20);
  assert.equal(reply.proposal.waiting.length, 0);
  assert.deepEqual(state, before);
  console.log("PASS: real Strands preview, 20 moved, 0 waiting, original unchanged.");
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
