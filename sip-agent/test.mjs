#!/usr/bin/env node
// node test.mjs    Offline checks. With WHISPER_MODEL set it also places one call from this computer to itself.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brain } from "./agent.mjs";
import { flowBrain } from "./flows.mjs";
import { vcon } from "./vcon.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sip-agent-test-"));
process.env.FLOW_DIR = tmp;
const ok = (name) => console.log("ok  " + name);

assert.match(flowBrain("intake").greeting, /^Hi, I'm Purple, an AI voice assistant\./);
assert.equal((await flowBrain("booking").brain("can I talk to a person", {})).handoff, true);
ok("each flow says it is AI, and asking for a person hands off");
assert.match((await brain("What is the status of order A one zero four one?", {})).say, /shipped/);
assert.match((await brain("And what about order A one zero four two?", {})).say, /processing/);
assert.match((await brain("What is the weather?", {})).say, /outside this demo/);
ok("order answers, and it says when something is outside the demo");

const talk = async (name, lines) => { const f = flowBrain(name), state = {}, out = []; for (const l of lines) out.push(await f.brain(l, state)); return out; };
assert.equal((await talk("intake", ["My name is Sam", "a broken light", "yes"])).at(-1).end, true);
assert.match((await talk("booking", ["Monday", "yes"])).at(-1).say, /booked/);
assert.match((await talk("booking", ["Monday"])).at(-1).say, /already have/);
assert.equal(JSON.parse(fs.readFileSync(path.join(tmp, "bookings.json"))).length, 1);
assert.equal((await talk("reminder", ["yes", "five"])).at(-1).end, true);
assert.equal((await talk("transfer", ["I want a person"])).at(-1).handoff, true);
assert.match((await talk("receptionist", ["what are your opening hours"])).at(-1).say, /nine to five/);
ok("intake, booking (not made twice), reminder, transfer and receptionist");
const [urgent] = await talk("transfer", ["There is an emergency"]);
assert.match(urgent.say, /call emergency services/); assert.equal(urgent.end, true); assert.ok(!urgent.handoff);
assert.equal((await talk("reminder", ["Can I talk to a person?"])).at(-1).handoff, true);
ok("an emergency is refused, and the reminder hands over to a person");

const caller = await talk("two-agent-caller", ["What is your sample order number?", "Thanks. I have recorded sample order number 12345. This test is complete."]);
assert.deepEqual(caller.map((r) => r.say), ["12345", "Thanks. The test is complete."]);
const receiver = await talk("two-agent-receiver", ["What is your sample order number?", "one two three four five", "Thanks. The test is complete."]);
assert.deepEqual(receiver.map((r) => r.say), ["What is your sample order number?", "Thanks. I have recorded sample order number 12345. This test is complete.", ""]);
assert.equal((await talk("two-agent-receiver", ["hello", "hello"])).at(-1).say, ""); // off the script: no second question
ok("two-agent roles: each line once, then the call ends");

const example = JSON.parse(fs.readFileSync(path.join(here, "receptionist.example.json")));
assert.ok(example.greeting && example.goals.length && example.fallback);
const now = new Date().toISOString();
const v = vcon({ role: "agent", started: now, ended: now, turns: [{ who: "them", text: "hello", at: now }] });
assert.equal(v.parties.length, 2); assert.equal(v.dialog.length, 1); assert.ok(v.uuid && v.vcon);
ok("receptionist example and vCon shape");

if (!process.env.WHISPER_MODEL) console.log("skipped  local call: set WHISPER_MODEL to run it");
else {
  const env = { ...process.env, SIP_HOST: "127.0.0.1", SIP_SERVER: "", STUN_SERVER: "", SIP_PASSWORD: "", FLOW: "", VCON_DIR: "" };
  const port = 5600 + Math.floor(Math.random() * 300);
  const answer = spawn(process.execPath, ["run.mjs", "answer"], { cwd: here, env: { ...env, SIP_PORT: String(port), SIP_USER: "agent" } });
  await new Promise((r) => answer.stdout.on("data", (d) => /waiting for calls/.test(d) && r()));
  const call = spawn(process.execPath, ["run.mjs", "call", `sip:agent@127.0.0.1:${port}`], { cwd: here, env: { ...env, SIP_PORT: "0", SIP_USER: "caller" } });
  let out = "";
  call.stdout.on("data", (d) => (out += d));
  const limit = setTimeout(() => call.kill(), 120000);
  await new Promise((r) => call.on("exit", r));
  clearTimeout(limit); answer.kill("SIGINT");
  assert.match(out, /shipped/i, out);
  ok("one local call: the agent said the order is shipped");
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log("passed");
