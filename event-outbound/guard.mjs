#!/usr/bin/env node
// Controlled outbound testing: your calling command runs only for numbers on the event allowlist.
//   node guard.mjs check <number>
//   node guard.mjs call <number> -- <your calling command, with {number} where the number goes>
//   node guard.mjs stop        (create the STOP file and block everything)
//   node guard.mjs resume
import fs from "node:fs";
import { spawn } from "node:child_process";

const file = (name) => new URL(name, import.meta.url);
const read = (name, fallback) => { try { return JSON.parse(fs.readFileSync(file(name))); } catch { return fallback; } };
const norm = (s) => (/^sip:/i.test(s || "") ? s.trim().toLowerCase() : String(s || "").replace(/[\s().-]/g, ""));
const [, , cmd, number, ...rest] = process.argv;
if (cmd === "stop") { fs.writeFileSync(file("STOP"), new Date().toISOString()); console.log("Stopped. No calls will start."); process.exit(0); }
if (cmd === "resume") { fs.rmSync(file("STOP"), { force: true }); console.log("Resumed."); process.exit(0); }

const list = read("allowlist.json", null);
if (!list) { console.error("Put the event's allowlist.json next to guard.mjs."); process.exit(2); }
const log = read("calls.json", []), target = norm(number);
function block(why) {
  fs.appendFileSync(file("blocked.log"), `${new Date().toISOString()} ${target} ${why}\n`);
  console.error(`Blocked: ${why}.`); process.exit(1);
}
if (fs.existsSync(file("STOP"))) block("stopped by the host");
if (!list.numbers.some((n) => norm(n.address) === target)) block("not on the event allowlist");
if (log.filter((c) => c.to === target).length >= (list.callsPerNumber || 10)) block("call limit for this number reached");
const since = log.length ? (Date.now() - log[log.length - 1].at) / 1000 : Infinity;
if (since < (list.secondsBetweenCalls || 30)) block(`wait ${Math.ceil((list.secondsBetweenCalls || 30) - since)} seconds`);
if (cmd === "check") { console.log("Allowed."); process.exit(0); }
if (cmd !== "call" || rest[0] !== "--" || !rest[1]) { console.error("Usage: node guard.mjs call <number> -- <command with {number}>"); process.exit(2); }

fs.writeFileSync(file("calls.json"), JSON.stringify([...log, { to: target, at: Date.now() }]));
const argv = rest.slice(1).map((a) => a.replaceAll("{number}", target));
const child = spawn(argv[0], argv.slice(1), { stdio: "inherit", detached: true });
const end = () => { try { process.kill(-child.pid, "SIGTERM"); } catch {} };
const watch = setInterval(() => { if (fs.existsSync(file("STOP"))) { console.error("Stopped by the host."); end(); } }, 500);
process.on("SIGINT", end);
child.on("error", (e) => { console.error(e.message); process.exit(2); });
child.on("exit", (code) => { clearInterval(watch); process.exit(code ?? 1); });
