#!/usr/bin/env node
// Checks the files only. The real test is: pipecat eval run scenarios/first_scenario.yaml
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const env = read(".env.example").split("\n").filter((l) => l && !l.startsWith("#"));
assert.deepEqual(env.map((l) => l.split("=")[0]), ["DEEPGRAM_API_KEY", "OPENAI_API_KEY", "CARTESIA_API_KEY"]);
assert.ok(env.every((l) => l.endsWith("=")), "the example holds no keys");
assert.match(read("scenarios/first_scenario.yaml"), /turns:[\s\S]*user:[\s\S]*eval:/);
console.log("ok  three key names with no values, and one scripted scenario\npassed");
