#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
const rows = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8").trim().split("\n");
assert.equal(rows("sheet.csv").length, 11);
console.log("ok  the sheet has ten callers\npassed");
