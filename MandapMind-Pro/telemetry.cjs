const { Metrics, MetricUnit } = require("@aws-lambda-powertools/metrics");
function observe(plan, phase = "Saved") {
  const metrics = new Metrics({
    namespace: "MandapMind",
    serviceName: "wedding-planner",
  });
  for (const [key, count] of Object.entries({
    GuestsSeated: plan.seated,
    GuestsWaiting: plan.waiting.length,
    GuestsMoved: plan.moved,
    PlacesOpen: plan.open,
  })) {
    metrics.addMetric(key, MetricUnit.Count, count);
  }
  metrics.addMetadata("Phase", phase);
  const envelope = metrics.serializeMetrics();
  metrics.publishStoredMetrics();
  return envelope;
}
module.exports = { observe };
module.exports.audit = function (d) {
  const p = require("./engine.js").solve(d);
  p.moved = d.last?.moved || 0;
  const checks = { capacity: 0, access: 0, warmth: 0, separation: 0 };
  for (const t of p.tables) {
    if (t.guests.length > 10 || (t.closed && t.guests.length))
      checks.capacity++;
    checks.access += t.guests.filter((g) => g.access && !t.access).length;
    checks.warmth += t.guests.filter((g) => g.warm && t.score < 55).length;
    checks.separation += d.rules.filter((rule) =>
      rule.every((f) => t.guests.some((g) => g.family === f)),
    ).length;
  }
  return {
    version: d.version,
    checks,
    metrics: observe(p, "Audit"),
    provider: process.env.MM_TABLE
      ? "AWS Lambda · DynamoDB"
      : "Local Node.js · file storage",
  };
};
