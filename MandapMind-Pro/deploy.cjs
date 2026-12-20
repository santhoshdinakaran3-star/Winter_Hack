const fs = require("node:fs"),
  crypto = require("node:crypto"),
  { execFileSync } = require("node:child_process");
process.chdir(__dirname);
process.env.AWS_PAGER = "";
const region = process.env.AWS_REGION || "ap-south-1",
  stack = "mandapmind-winter";
const stage = ".build/function";
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
for (const file of [
  "index.html",
  "app.js",
  "manager.js",
  "style.css",
  "scene.js",
  "stage.webp",
  "sample.csv",
  "venue0.jpg",
  "venue1.jpg",
  "venue2.jpg",
  "engine.js",
  "events.cjs",
  "cloud.cjs",
  "telemetry.cjs",
  "planner.cjs",
  "vendor",
  "node_modules/@aws-lambda-powertools",
  "node_modules/@aws/lambda-invoke-store",
]) {
  fs.cpSync(file, stage + "/" + file, { recursive: true });
}
console.log("Built Lambda bundle in", stage);
if (process.argv.includes("--build-only")) process.exit(0);
function aws(...args) {
  return execFileSync("aws", [...args, "--region", region], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
}
async function main() {
  const account = aws(
    "sts",
    "get-caller-identity",
    "--query",
    "Account",
    "--output",
    "text",
  );
  if (!/^\d{12}$/.test(account)) throw Error("AWS sign-in required");
  const bucket = "mandapmind-artifacts-" + account + "-" + region;
  try {
    aws(
      "s3api",
      "head-bucket",
      "--bucket",
      bucket,
      "--expected-bucket-owner",
      account,
    );
  } catch {
    aws("s3", "mb", "s3://" + bucket);
  }
  const passfile = ".build/manager-" + account + "-" + region + ".txt";
  if (!fs.existsSync(passfile))
    fs.writeFileSync(passfile, crypto.randomBytes(24).toString("hex"), {
      mode: 0o600,
    });
  const password = fs.readFileSync(passfile, "utf8").trim();
  if (!/^[a-f0-9]{48}$/.test(password))
    throw Error("Unexpected local password format");
  const hash = crypto.createHash("sha256").update(password).digest("hex");
  console.log("Packaging for", region);
  aws(
    "cloudformation",
    "package",
    "--template-file",
    "template.yaml",
    "--s3-bucket",
    bucket,
    "--s3-prefix",
    "planner",
    "--output-template-file",
    ".build/packaged.yaml",
  );
  console.log("Deploying resources. This can take several minutes.");
  aws(
    "cloudformation",
    "deploy",
    "--template-file",
    ".build/packaged.yaml",
    "--stack-name",
    stack,
    "--capabilities",
    "CAPABILITY_IAM",
    "--parameter-overrides",
    "ManagerHash=" + hash,
    "--no-fail-on-empty-changeset",
  );
  const url = aws(
    "cloudformation",
    "describe-stacks",
    "--stack-name",
    stack,
    "--query",
    "Stacks[0].Outputs[?OutputKey=='SiteUrl'].OutputValue | [0]",
    "--output",
    "text",
  );
  if (
    new URL(url).hostname.split(".").slice(1).join(".") !==
    "execute-api." + region + ".amazonaws.com"
  )
    throw Error("Check stack SiteUrl");
  const headers = {
    authorization:
      "Basic " + Buffer.from("manager:" + password).toString("base64"),
  };
  console.log("Stack URL:", url);
  for (let i = 0; i < 8; i++) {
    try {
      const locked = await fetch(url, { redirect: "error" });
      const api = await fetch(new URL("/api/events", url), {
        headers,
        redirect: "error",
      });
      const page = await fetch(url, { headers, redirect: "error" });
      if (
        locked.status === 401 &&
        api.ok &&
        Array.isArray(await api.json()) &&
        page.ok &&
        (await page.text()).includes("MandapMind")
      ) {
        console.log(
          "PASS: login gate, API and app. Username: manager. Password file:",
          passfile,
        );
        return;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw Error(
    "Stack created but verification failed. Inspect CloudWatch and stack outputs.",
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
