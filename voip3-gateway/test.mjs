#!/usr/bin/env node
// Offline: the files are present, the script parses and a missing setting is named. No account is used.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["start.mjs", "setup.sh", "call.html", "rvoip.patch", "LICENSE.rvoip", ".env.example"]) assert.ok(fs.existsSync(path.join(here, f)), f + " is missing");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kit-test-"));
for (const d of ["voip3-gateway", "sip-agent"]) fs.cpSync(path.join(here, "..", d), path.join(tmp, d), { recursive: true, filter: (s) => !/(\/|^)(\.env|rvoip|opus-sys|node_modules)(\/|$)/.test(s.slice(path.join(here, "..").length)) });
const env = { PATH: process.env.PATH };
const r = spawnSync(process.execPath, [path.join(tmp, "voip3-gateway", "start.mjs")], { env, encoding: "utf8", timeout: 20000 });
assert.equal(r.status, 1);
assert.match(r.stderr, /set SIP_SERVER in voip3-gateway\/\.env/);
fs.rmSync(tmp, { recursive: true, force: true });
console.log("ok  files present and the first missing setting is named\npassed");
