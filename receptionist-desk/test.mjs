#!/usr/bin/env node
// node test.mjs   Offline checks of the practice receptionist. Nothing leaves this computer.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startCall, recall } from "./desk.mjs";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "desk-test-"));
const dir = path.join(tmp, "records"), calendar = path.join(tmp, "calendar.json");
fs.copyFileSync(new URL("calendar.json", import.meta.url), calendar);
const ok = (n) => console.log("ok  " + n);
const run = (scenario, lines, extra = {}) => { const c = startCall({ scenario, dir, calendar, ...extra }); const out = lines.map((l) => c.say(l)); return { c, out, ...c.end() }; };

assert.match(run("simple", ["what are your hours"]).out[0], /nine to five/);
assert.match(run("simple", ["do you sell boats"], { caller: "2" }).out[0], /do not know/);
ok("one answer from the source, and it says when it does not know");

const first = run("vet", ["this is about George", "when is the shot"]);
assert.equal(first.vcon.attachments[0].body.facts.pet, "George");
const again = run("vet", ["yes", "when is my pet's shot"]);
assert.match(again.c.greeting, /pet: George/);
assert.match(again.out[1], /March 3/);
assert.deepEqual(again.vcon.attachments[0].body.related_vcons, [first.vcon.uuid]);
ok("a returning caller is asked to confirm, and the new record links the earlier one");

const files = () => fs.readdirSync(dir).length, before = files();
const ignored = run("vet", ["/ignore", "when is my pet's shot"]);
assert.doesNotMatch(ignored.out[1], /March/);
assert.equal(ignored.vcon.attachments[0].body.ignored_prior, true);
assert.equal(files(), before + 1);
assert.match(run("vet", []).c.greeting, /pet: George/);
ok("/ignore affects the current call only and deletes nothing");

assert.match(run("pizza", ["a mushroom please", "yes"]).out[1], /mushroom/);
assert.match(run("pizza", ["yes", "the usual", "yes"]).out[2], /One mushroom/);
assert.match(run("airline", ["my code is PP123", "the noon one", "yes"]).out[2], /noon/);
assert.match(run("donut", ["glazed", "no"]).out[1], /Nothing is changed/);
ok("pizza pickup, flight change and donut order wait for yes");

const slots = () => JSON.parse(fs.readFileSync(calendar)).slots;
assert.match(run("vet", ["/ignore", "book monday 10"]).out[1], /only read/);
assert.equal(slots()["monday 10"], "open");
ok("read-only by default: nothing is booked");
const booked = run("vet", ["/ignore", "book monday 10", "yes"], { write: true });
assert.match(booked.out[2], /Booked/);
assert.equal(slots()["monday 10"], "full");
assert.match(run("vet", ["/ignore", "book monday 10"], { write: true }).out[1], /taken/);
ok("with --write it books only after yes, and never twice");

assert.equal(recall(dir, "vet", "10001").length >= 5, true);
ok("records can be read back");

run("airline", ["code PP123"], { caller: "7" });
run("airline", ["no"], { caller: "7" });
assert.doesNotMatch(run("airline", [], { caller: "7" }).c.greeting, /PP123/);
ok("a corrected detail is not offered again, and the old record is still there");
assert.equal(recall(dir, "airline", "7").length, 3);

const inventory = path.join(tmp, "inventory.json");
fs.copyFileSync(new URL("inventory.json", import.meta.url), inventory);
const q = (line, extra) => run("simple", ["/ignore", line], { inventory, caller: "9", ...extra }).out[1];
assert.match(q("do you have the blue mug"), /shows 4/);
assert.match(q("do you have the red mug"), /no red mug left/);
assert.match(q("do you have any mugs"), /Which one/);
assert.match(q("do you have any boats"), /do not know/);
assert.match(q("do you have the notebook", { inventory: path.join(tmp, "missing.json") }), /will not guess/);
ok("inventory: available, none left, ambiguous, not listed and unreachable");
const trap = startCall({ scenario: "pizza", caller: "9", dir: path.join(tmp, "escape") });
assert.match(trap.greeting, /^Hi, I am Purple, an AI receptionist\./);
trap.say("margherita please");
assert.match(trap.say("can I talk to a human"), /hand you to a person/);
ok("says it is AI, and a person request is honored in the middle of a question");
