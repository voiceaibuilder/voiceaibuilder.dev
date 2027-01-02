#!/usr/bin/env node
// A practice receptionist you type to. Every call ends in a new vCon; earlier ones are read, never changed or deleted.
//   node desk.mjs <simple|vet|pizza|airline|donut> [--caller 10001] [--write]
// Type what the caller says. /memory shows what was recalled, /ignore drops prior context for this call only,
// /end hangs up. Without --write the calendar is read-only.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
export const SCENARIOS = read(path.join(here, "scenarios.json"));
// Said first on every call: it is AI, and how to reach a person.
export const OPENING = "Hi, I am Purple, an AI receptionist. Say human at any time to request a person.";

// Only this caller's records for this business. The newest comes last.
export function recall(dir, scenario, caller) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".vcon.json")).map((f) => read(path.join(dir, f)))
    .map((v) => ({ uuid: v.uuid, at: v.created_at, ...v.attachments[0].body }))
    .filter((r) => r.scenario === scenario && r.caller === caller).sort((a, b) => a.at.localeCompare(b.at) || a.related_vcons.length - b.related_vcons.length);
}

// The latest value of each remembered fact. A call that ignored memory still records its own facts.
export function summary(records) {
  const facts = {};
  for (const r of records) for (const [k, v] of Object.entries(r.facts)) if (v === null) delete facts[k]; else facts[k] = v;
  return facts;
}

const line = (facts) => Object.entries(facts).map(([k, v]) => `${k}: ${v}`).join(", ");

export function startCall({ scenario, caller = "10001", dir = path.join(here, "records"), calendar = path.join(here, "calendar.json"), inventory = path.join(here, "inventory.json"), write = false }) {
  const s = SCENARIOS[scenario];
  if (!s) throw new Error(`unknown scenario ${scenario}: use ${Object.keys(SCENARIOS).join(", ")}`);
  const prior = recall(dir, scenario, caller), remembered = summary(prior); // read before the first word
  const started = new Date().toISOString();
  const call = { scenario, caller, turns: [], facts: {}, tools: [{ tool: "read prior records", found: prior.length }], ignored: false, outcome: "no request completed", next: "none", prior };
  let pending = null, memoryOffered = false;
  const agent = (text) => { call.turns.push({ who: "agent", text, at: new Date().toISOString() }); return text; };

  memoryOffered = line(remembered) !== "";
  const hello = `${OPENING} ${s.greeting.replace(/^Hello, /, "")}`;
  call.greeting = agent(memoryOffered ? `${hello} This number has called before. I have ${line(remembered)}. Is that still right?` : hello);

  call.say = (heard) => {
    const t = heard.trim(), low = t.toLowerCase();
    if (low === "/memory") return call.ignored ? "Memory is ignored for this call." : prior.length ? `Recalled from ${prior.length} earlier call(s): ${line(remembered) || "no saved detail"}.` : "No earlier calls for this number.";
    call.turns.push({ who: "caller", text: t, at: new Date().toISOString() });
    if (low === "/ignore") {
      call.ignored = true; memoryOffered = false; pending = null;
      call.tools.push({ tool: "ignore prior context", scope: "this call only", deleted: 0 });
      return agent("All right. I will not use anything from earlier calls during this one. Nothing is deleted. How can I help?");
    }
    // A request for a person is honored at once, even in the middle of a yes or no question.
    if (/\b(person|human|someone)\b/.test(low)) { memoryOffered = false; pending = null; return agent(route(t, low)); }
    const yes = /^(yes|yeah|correct|right|please)\b/.test(low), no = /^(no|nope|wrong|not)\b/.test(low);
    if (memoryOffered) {
      memoryOffered = false;
      if (yes) { call.tools.push({ tool: "confirm remembered detail", result: "confirmed" }); return agent("Good. How can I help today?"); }
      if (no) { call.tools.push({ tool: "confirm remembered detail", result: "corrected" }); for (const k of Object.keys(remembered)) { call.facts[k] = null; delete remembered[k]; } return agent("Thank you. I will not rely on it. How can I help today?"); }
    }
    if (pending) {
      const p = pending; pending = null;
      if (yes) return agent(p.yes());
      if (no) { call.outcome = `${p.what} declined, nothing changed`; return agent("Nothing is changed. What would you like instead?"); }
      pending = p; return agent("Please answer yes or no.");
    }
    return agent(route(t, low));
  };

  const confirm = (what, question, done) => { pending = { what, yes: done }; return question; };

  function slot(low) {
    const cal = read(calendar), asked = Object.keys(cal.slots).find((k) => low.includes(k));
    const open = Object.keys(cal.slots).filter((k) => cal.slots[k] === "open");
    call.tools.push({ tool: "read calendar", result: asked ? `${asked} is ${cal.slots[asked]}` : `${open.length} open` });
    if (!asked) return open.length ? `I can see these open times: ${open.join(", ")}. Which one?` : "I see no open time. I can take a message.";
    if (cal.slots[asked] !== "open") return `${asked} is taken. ${open.length ? `Open times: ${open.join(", ")}.` : "I see no open time."}`;
    if (!write) { call.outcome = "availability read, nothing booked"; call.next = "a person confirms the booking"; return `${asked} is open. I can only read the calendar, so nothing is booked.`; }
    return confirm("booking", `${asked} is open. Shall I book it?`, () => {
      const now = read(calendar);
      if (now.slots[asked] !== "open") { call.outcome = "booking failed, slot was taken"; return "That time was just taken. Nothing is booked."; }
      now.slots[asked] = "full";
      fs.writeFileSync(calendar, JSON.stringify(now, null, 2));
      call.tools.push({ tool: "write calendar", result: `${asked} booked` });
      call.facts.appointment = asked; call.outcome = `booked ${asked}`; call.next = "reminder before the visit";
      return `Booked. ${asked} is in the calendar.`;
    });
  }

  // Read only. Available, none left and not on the list are three different answers.
  function stock(low) {
    let list;
    try { list = read(inventory); } catch { call.tools.push({ tool: "read inventory", result: "failed" }); call.outcome = "inventory unreachable"; return "I cannot reach the stock list, so I will not guess."; }
    const full = Object.keys(list).find((k) => low.includes(k));
    const near = full ? [full] : Object.keys(list).filter((k) => k.split(" ").some((w) => new RegExp(`\\b${w}s?\\b`).test(low)));
    if (near.length > 1) return `Which one: ${near.join(" or ")}?`;
    const item = near[0];
    call.tools.push({ tool: "read inventory", result: item ? `${item}: ${list[item]}` : "not listed" });
    if (!item) { call.outcome = "item not listed"; return "That is not on my stock list, so I do not know."; }
    call.outcome = `stock checked: ${item}`;
    return list[item] ? `Yes. The list shows ${list[item]} of the ${item}.` : `No. The list shows no ${item} left.`;
  }

  function route(t, low) {
    if (/\b(person|human|someone)\b/.test(low)) { call.outcome = "handed to a person"; call.next = "a person calls back"; return "I will hand you to a person."; }
    if (s.pets) {
      const usual = /\b(my pet|shot|vaccin)/.test(low) ? call.facts.pet || (!call.ignored && remembered.pet) || "" : "";
      const pet = Object.keys(s.pets).find((p) => low.includes(p)) || usual.toLowerCase();
      if (pet && s.pets[pet]) { const name = pet[0].toUpperCase() + pet.slice(1); call.facts.pet = name; if (/shot|vaccin|remind/.test(low)) { call.outcome = "gave a practice reminder date"; return s.pets[pet].shot; } return `I have ${name}, the ${s.pets[pet].kind}. Would you like the reminder date or a visit?`; }
      if (/shot|vaccin|remind/.test(low)) return "Which pet is it?";
    }
    if (s.menu) {
      const item = s.menu.find((m) => low.includes(m));
      if (item) return confirm("order", `One ${item} for ${s.order}. Is that right?`, () => { call.facts["usual order"] = item; call.outcome = `order for one ${item}`; call.next = "prepare for pickup"; return `Thank you. One ${item}, saved as a practice order.`; });
      if (/\b(usual|same)\b/.test(low) && !call.ignored && remembered["usual order"]) { const u = remembered["usual order"]; return confirm("order", `Last time it was ${u}. Shall I order that?`, () => { call.facts["usual order"] = u; call.outcome = `order for one ${u}`; call.next = "prepare for pickup"; return `Done. One ${u}.`; }); }
      if (/\b(menu|have|flavors|order)\b/.test(low)) return `Today we have ${s.menu.join(", ")}.`;
    }
    if (s.reservations) {
      const code = Object.keys(s.reservations).find((c) => low.replace(/[^a-z0-9]/g, "").includes(c));
      if (code) { call.facts.reservation = code.toUpperCase(); return `Reservation ${code.toUpperCase()} is on ${s.reservations[code].now}. I can offer ${s.reservations[code].other.join(" or ")}.`; }
      const held = s.reservations[(call.facts.reservation || (!call.ignored && remembered.reservation) || "").toLowerCase()];
      const pick = held?.other.find((o) => low.includes(o.includes("noon") ? "noon" : "evening"));
      if (pick) return confirm("change", `Change from ${held.now} to ${pick}?`, () => { call.facts.flight = pick; call.outcome = `practice change to ${pick}`; return `Changed in this practice only: ${pick}.`; });
      if (/change|flight|reservation/.test(low)) return "What is the practice reservation code?";
    }
    if (scenario === "simple" && /\b(stock|do you have|any)\b/.test(low)) return stock(low);
    if (/\b(book|appointment|visit|time|available|monday|tuesday|friday)\b/.test(low)) return slot(low);
    const key = Object.keys(s.answers).find((k) => s.answers[k] && low.includes(k));
    if (key) { call.outcome = `answered ${key}`; return s.answers[key]; }
    return "I do not know that one. I can take a message or get you a person.";
  }

  // One new record per call. "wx" refuses to overwrite a file that exists.
  call.end = () => {
    const ended = new Date().toISOString(), ms = Date.parse(started), bytes = crypto.randomBytes(16);
    bytes.writeUIntBE(ms, 0, 6); bytes[6] = (bytes[6] & 0x0f) | 0x80; bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const h = bytes.toString("hex"), uuid = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
    const v = {
      vcon: "0.5.0", uuid, created_at: ended, subject: `${s.business} practice call`,
      parties: [{ name: `Test caller ${caller}`, sip: "sip:caller@example.invalid", type: "person" }, { name: s.business, sip: "sip:agent@example.invalid", type: "bot" }],
      sessions: [{ start: started, parties: [0, 1], dialog: call.turns.map((_, i) => i) }],
      dialog: call.turns.map((x) => ({ type: "text", start: x.at, parties: x.who === "agent" ? 1 : 0, mediatype: "text/plain", encoding: "none", body: x.text })),
      attachments: [{ purpose: "call summary", start: started, party: 1, dialog: 0, session: 0, mediatype: "application/json", encoding: "json", body: {
        scenario, caller, purpose: `${s.business} practice`, facts: call.facts, tools: call.tools, outcome: call.outcome, next_action: call.next,
        ignored_prior: call.ignored, related_vcons: call.ignored ? [] : prior.map((r) => r.uuid),
        consent_note: "Practice record with made-up data. Keep or delete it by your own rule; this program never deletes." } }],
      analysis: [],
    };
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${scenario}-${caller}-${uuid.slice(-12)}.vcon.json`);
    fs.writeFileSync(file, JSON.stringify(v, null, 2), { flag: "wx" });
    return { file, vcon: v };
  };
  return call;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), scenario = args.find((a) => !a.startsWith("--") && SCENARIOS[a]) || args[0];
  const at = args.indexOf("--caller"), caller = at >= 0 ? args[at + 1] : "10001";
  const call = startCall({ scenario, caller, write: args.includes("--write") });
  console.log(`PRACTICE, typed, not a phone call.\nagent: ${call.greeting}`);
  const input = readline.createInterface({ input: process.stdin });
  for await (const heard of input) {
    if (heard.trim() === "/end") break;
    if (!process.stdin.isTTY) console.log(`you: ${heard}`);
    console.log(`agent: ${call.say(heard)}`);
  }
  input.close();
  console.log(`\nsaved ${path.relative(process.cwd(), call.end().file)}`);
}
