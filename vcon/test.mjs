#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import { inspect } from "./inspect.mjs";
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
assert.ok(inspect(read("sample.json")).some((l) => l.startsWith("parties 2")));
const fwd = inspect(read("sample-fwd-shape.json"));
assert.ok(fwd.some((l) => l.includes("Testing my new softphone.")));
assert.ok(!fwd.join("\n").match(/https?:|#\d/), "no links or numbers in the output");
assert.throws(() => inspect({}), /not a vCon/);
console.log("ok  both samples read, no links or numbers printed, a wrong file is refused\npassed");
