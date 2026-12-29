// Starts the rvoip gateway and the relay that places your FWD call.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
if (fs.existsSync(here(".env"))) process.loadEnvFile(here(".env"));
// A sip: address (for example an agent on this computer) needs no FWD account.
for (const k of /^sip:/.test(process.env.RELAY_TO || "") ? [] : ["SIP_SERVER", "SIP_USER", "SIP_PASSWORD", "RELAY_TO"]) if (!process.env[k]) { console.error(`set ${k} in voip3-gateway/.env`); process.exit(1); }
const bin = here("rvoip/examples/target/debug/rvoip-example-customer-escalation-sip-webrtc");
if (!fs.existsSync(bin)) { console.error("run ./setup.sh first"); process.exit(1); }
const password = randomBytes(12).toString("hex"), kids = [];
const run = (cmd, args, opts) => { const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts }); kids.push(p); p.on("exit", (code) => { console.error(`${cmd.split("/").pop()} stopped (${code})`); stop(); }); return p; };
const stop = () => { for (const p of kids) p.kill("SIGINT"); setTimeout(() => process.exit(0), 1500); };
for (const s of ["SIGINT", "SIGTERM"]) process.once(s, stop);
const gateway = run(bin, ["--http-bind", "127.0.0.1:8770", "--ws-bind", "127.0.0.1:8771", "--sip-bind", "127.0.0.1:5095", "--domain", "127.0.0.1:5095", "--alice-password", password], { cwd: here("rvoip/examples/12-customer-escalation-sip-webrtc"), env: { ...process.env, RUST_LOG: "error" } });
let started = false;
gateway.stdout.on("data", (d) => {
  if (started || !/registrar/i.test(d)) return;
  started = true;
  const relay = run(process.execPath, [here("../sip-agent/relay.mjs")], { env: { ...process.env, EDGE_SERVER: "127.0.0.1:5095", EDGE_USER: "alice", EDGE_PASSWORD: password } });
  relay.stderr.on("data", (e) => process.stderr.write(e));
  relay.stdout.on("data", (o) => { process.stdout.write(o); if (/relay ready/.test(o)) console.log("Open http://127.0.0.1:8770 in Chrome and press Call."); });
});
