// Practical call flows for the starter agent. Choose one with FLOW=intake|booking|reminder|transfer|receptionist.
// FLOW=two-agent-caller and FLOW=two-agent-receiver are the two fixed roles of a two-agent SIP test.
// Each tool writes a JSON file you can open (FLOW_DIR, default: this folder), so you can see what the call did.
import fs from "node:fs";
import { DISCLOSURE } from "./agent.mjs";

const file = (name) => `${process.env.FLOW_DIR || "."}/${name}.json`;
const load = (name) => { try { return JSON.parse(fs.readFileSync(file(name), "utf8")); } catch { return []; } };
const save = (name, rows) => fs.writeFileSync(file(name), JSON.stringify(rows, null, 2));
const silent = (t) => !/[a-z0-9]/.test(t) || /\[(blank_audio|silence|music|noise)/.test(t);
const bye = (t) => /(goodbye|bye now|that is all)/.test(t);
const SLOTS = { monday: "Monday at 10", tuesday: "Tuesday at 2", friday: "Friday at 4" };

// FLOW=receptionist reads receptionist.json (FLOW_DIR), the file a VoiceAIBuilder receptionist template exports.
const DEMO = { business: "the demo shop", greeting: "Hello, this is the demo receptionist. How can I help you?",
  goals: [{ goal: "opening hours", answer: "We are open nine to five, Monday to Friday." }, { goal: "book an appointment", answer: "book" }],
  fallback: "I can take a message or get you a person. Which would you like?" };
const desk = () => { try { return { ...DEMO, ...JSON.parse(fs.readFileSync(file("receptionist"), "utf8")) }; } catch { return DEMO; } };
const ONES = new Set(["that", "this", "with", "have", "want", "would", "like", "your", "about", "from", "need", "make", "there"]);
const keys = (goal) => goal.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !ONES.has(w)).map((w) => w.replace(/s$/, ""));

const yes = (t) => /\b(yes|yeah|yep|sure|correct|right|please do)\b/.test(t) && !/\b(no|not|wrong)\b/.test(t);
const no = (t) => /\b(no|not|wrong|cancel)\b/.test(t);
const taken = (day) => load("bookings").find((b) => b.slot === SLOTS[day]);

// Check first, book only after the caller says yes. Asking for a booked slot again changes nothing.
function slot(t, state, after) {
  const low = t.toLowerCase();
  if (state.offer) {
    if (yes(low)) { const b = book(state.offer); state.offer = state.booking = null; return { say: `You are booked for ${b.slot}.${after}` }; }
    if (no(low)) { state.offer = null; return { say: "Nothing is booked. I have Monday, Tuesday or Friday. Which day?" }; }
    return { say: `Shall I book ${SLOTS[state.offer]}? Yes or no.` };
  }
  const day = Object.keys(SLOTS).find((d) => low.includes(d));
  if (!day) return { say: "I have Monday, Tuesday or Friday. Which day?" };
  if (taken(day)) { state.booking = null; return { say: `You already have ${SLOTS[day]}.${after}` }; }
  state.offer = day;
  return { say: `${SLOTS[day]} is open. Shall I book it?` };
}

// add once: the same booking asked for twice stays one booking
export function book(day) {
  const rows = load("bookings"), slot = SLOTS[day], had = rows.find((b) => b.slot === slot);
  if (had) return { ...had, again: true };
  const row = { id: "B" + String(rows.length + 1).padStart(3, "0"), slot };
  save("bookings", [...rows, row]);
  return { ...row, again: false };
}

// The two-agent test. Each line is said at most once; anything off the script ends the call without a reply,
// so the two agents cannot keep answering each other.
const ASK = "What is your sample order number?";
const NUMBER = "12345", SPOKEN = "1 2 3 4 5"; // said digit by digit so the other side hears digits
const digits = (t) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
  .reduce((s, w, n) => s.replace(new RegExp(`\\b${w}\\b`, "g"), n), t.toLowerCase()).replace(/\D/g, "");
const hangUp = { say: "", end: true };

export const FLOWS = {
  "two-agent-caller": {
    exact: true, voice: "Daniel", greeting: ASK,
    brain(t, state) {
      const low = t.toLowerCase();
      if (state.answered) return /recorded|test is complete/.test(low) ? { say: "Thanks. The test is complete.", end: true } : hangUp;
      if (!/order number/.test(low)) return hangUp;
      state.answered = true;
      return { say: NUMBER, spoken: SPOKEN };
    },
  },
  "two-agent-receiver": {
    exact: true, greeting: "", // waits for the caller to speak first
    brain(t, state) {
      if (state.confirmed || silent(t.toLowerCase())) return hangUp;
      if (!state.asked) { state.asked = true; return { say: ASK }; }
      if (digits(t) !== NUMBER) return hangUp;
      state.confirmed = true; // stays on the line for the caller's thanks
      const line = (n) => `Thanks. I have recorded sample order number ${n}. This test is complete.`;
      return { say: line(NUMBER), spoken: line(SPOKEN) };
    },
  },
  intake: {
    greeting: "Hello, this is a demo intake line. Who is calling?",
    brain(t, state) {
      if (!state.name) { state.name = t.replace(/^(this is|my name is|it is|i am)\s+/i, "").replace(/[.!?]+$/, ""); return { say: "Thank you. What can we help you with?" }; }
      if (!state.reason) { state.reason = t.replace(/[.!?]+$/, ""); return { say: `I have ${state.name}, and: ${state.reason}. Is that right?` }; }
      if (no(t.toLowerCase())) { state.reason = null; return { say: "Tell me again what we can help you with." }; }
      if (!yes(t.toLowerCase())) return { say: "Is that right? Yes or no." };
      const row = { name: state.name, reason: state.reason, at: new Date().toISOString() };
      save("intake", [...load("intake"), row]); // the tool: one record per confirmed intake
      return { say: "I have saved your request. Goodbye.", end: true };
    },
  },
  booking: {
    greeting: "Hello, this is a demo booking line. I have Monday, Tuesday or Friday. Which day?",
    brain(t, state) {
      return slot(t, state, "");
    },
  },
  reminder: {
    greeting: "Hello, this is a demo reminder about your visit tomorrow. Will you be there, yes or no?",
    brain(t, state) {
      const low = t.toLowerCase();
      if (/\b(person|human|someone|representative)\b/.test(low)) return escalate("asked for a person", t);
      if (state.answer === undefined) {
        const answer = /\b(no|cannot|can't|not)\b/.test(low) ? "no" : /\b(yes|yeah|yep|sure|will)\b/.test(low) ? "yes" : null;
        if (!answer) return { say: "Please say yes or no." };
        state.answer = answer;
        return { say: "Thank you. From one to five, how easy was it to book?" };
      }
      const score = { one: 1, two: 2, three: 3, four: 4, five: 5 }[(/\b(one|two|three|four|five)\b/.exec(low) || [])[1]] || +(/[1-5]/.exec(low) || [0])[0];
      if (!score) return { say: "A number from one to five, please." };
      save("survey", [...load("survey"), { attending: state.answer, score, at: new Date().toISOString() }]);
      return { say: "Your answer is saved. Goodbye.", end: true };
    },
  },
  receptionist: {
    get greeting() { return desk().greeting; },
    brain(t, state) {
      const d = desk(), low = t.toLowerCase();
      if (state.message) { save("messages", [...load("messages"), { message: t, at: new Date().toISOString() }]); return { say: "I have saved your message. Goodbye.", end: true }; }
      if (state.booking) return slot(t, state, " Anything else?");
      if (/\b(person|human|someone|representative|operator)\b/.test(low)) return escalate("asked for a person", t);
      if (/\bmessage\b/.test(low)) { state.message = true; return { say: "Please tell me your message." }; }
      const hit = d.goals.map((g) => ({ g, n: keys(g.goal).filter((k) => low.includes(k)).length })).sort((x, y) => y.n - x.n)[0];
      if (hit?.n) {
        if (hit.g.answer === "book") { state.booking = true; return { say: "I have Monday, Tuesday or Friday. Which day?" }; }
        return { say: `${hit.g.answer} Anything else?` };
      }
      if ((state.tries = (state.tries || 0) + 1) > 1) return escalate("not understood twice", t);
      return { say: d.fallback };
    },
  },
  transfer: {
    greeting: "Hello, this is a demo help line. What is the problem?",
    brain(t, state) {
      // An emergency is not handled here: say so and stop.
      if (/(emergency|ambulance|\b911\b|\bfire\b)/i.test(t)) { save("transfers", [...load("transfers"), { reason: "emergency refused", heard: t, at: new Date().toISOString() }]); return { say: "I cannot help with an emergency. Hang up and call emergency services.", end: true }; }
      const why = /(person|human|someone|representative)/i.test(t) ? "asked for a person" : /(angry|cancel|complain|refund)/i.test(t) ? "complaint or cancellation" : /(broken|not working|urgent)/i.test(t) ? "urgent fault" : null;
      if (!why) return (state.tries = (state.tries || 0) + 1) > 1 ? escalate("not understood twice", t) : { say: "Please tell me a little more." };
      return escalate(why, t);
    },
  },
};
function escalate(reason, heard) {
  save("transfers", [...load("transfers"), { reason, heard, at: new Date().toISOString() }]);
  return { say: "I will hand you to a person.", handoff: true };
}

export function flowBrain(name) {
  const f = FLOWS[name];
  if (!f) throw new Error(`unknown FLOW ${name}: use ${Object.keys(FLOWS).join(", ")}`);
  // The two fixed test roles add no lines. Every other flow opens with the disclosure and honors a request for a person.
  const opening = () => `${DISCLOSURE} ${f.greeting.replace(/^Hello, t/, "T")}`;
  return { voice: f.voice, get greeting() { return f.exact ? f.greeting : opening(); }, brain: async (heard, state) => {
    const t = heard.trim();
    if (f.exact) return f.brain(t, state); // no added lines
    if (silent(t.toLowerCase())) return (state.silent = (state.silent || 0) + 1) > 1 ? { say: "I did not hear anything. Goodbye.", end: true } : { say: "I did not catch that." };
    if (bye(t.toLowerCase())) return { say: "Goodbye.", end: true };
    state.silent = 0;
    if (/\b(person|human|someone|somebody|representative|operator)\b/i.test(t) && !/(emergency|ambulance|\b911\b|\bfire\b)/i.test(t)) return escalate("asked for a person", t);
    return f.brain(t, state);
  } };
}
