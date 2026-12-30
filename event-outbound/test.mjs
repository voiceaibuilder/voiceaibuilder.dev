#!/usr/bin/env node
// Runs the guard in a temporary copy. No call is placed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-test-"));
for (const f of ["guard.mjs", "allowlist.example.json"]) fs.copyFileSync(new URL(f, import.meta.url), path.join(dir, f));
fs.copyFileSync(path.join(dir, "allowlist.example.json"), path.join(dir, "allowlist.json"));
const run = (...a) => spawnSync(process.execPath, [path.join(dir, "guard.mjs"), ...a]).status;
assert.equal(run("check", "+15555550100"), 0);
assert.equal(run("check", "+15555550199"), 1);
assert.equal(run("stop"), 0);
assert.equal(run("check", "+15555550100"), 1);
fs.rmSync(dir, { recursive: true, force: true });
console.log("ok  listed allowed, unlisted blocked, stop blocks everything\npassed");
