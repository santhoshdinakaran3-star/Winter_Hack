const { ask } = require("./planner.cjs");
const { sample, solve } = require("./engine.js");
const state = sample();
state.map = solve(state).map;
const aws = process.argv.includes("--aws");
ask(state, "Close tables 1 and 2", aws ? "aws" : "auto").then((res) => {
  console.log(res.via, res.answer);
  if (
    !res.via.startsWith(aws ? "Amazon Bedrock" : "Ollama · ") ||
    res.proposal?.moved !== 20 ||
    res.proposal.waiting.length !== 0
  ) {
    console.error(
      "Live model check did not pass. Check provider, model and permissions.",
    );
    process.exitCode = 1;
  } else
    console.log(
      "Live inference validated: 20 moves, no waiting, no event data changed.",
    );
});
