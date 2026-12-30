#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
read("scorecard.json");
const ten = read("ten-callers.json");
assert.equal((Array.isArray(ten) ? ten : ten.callers || Object.values(ten).find(Array.isArray)).length, 10);
console.log("ok  both files parse and there are ten callers\npassed");
