// The agent: speech to text (whisper.cpp), a small rule brain you can replace, text to speech (say or espeak-ng).
// No language model and no API key. Replace brain() with your own to add one.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const run = promisify(execFile);
// Every agent says it is AI at the start and how to reach a person.
export const DISCLOSURE = "Hi, I'm Purple, an AI voice assistant. Say human at any time to ask for a person.";
export const GREETING = `${DISCLOSURE} This is a test. What is your sample order number?`;
export const ORDERS = { A1041: "shipped", A1042: "processing" };
const WORDS = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, forty: 40, "forty one": 41, "forty two": 42 };

export function orderId(text) {
  let t = " " + text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ") + " ";
  t = t.replace(/ forty one /g, " 41 ").replace(/ forty two /g, " 42 ").replace(/ ten /g, " 10 ");
  for (const [w, n] of Object.entries(WORDS)) t = t.replaceAll(` ${w} `, ` ${n} `);
  const digits = t.replace(/(\d)\s+(?=\d)/g, "$1");
  const m = /\b[a-z]?\s?(\d{4})\b/.exec(digits);
  return m ? "A" + m[1] : null;
}

// A read-only lookup. LOOKUP_DELAY_MS makes it slow, to test the timeout.
export async function lookup(id, { delayMs = +(process.env.LOOKUP_DELAY_MS || 0), timeoutMs = 2000 } = {}) {
  if (delayMs > timeoutMs) { await new Promise((r) => setTimeout(r, timeoutMs)); throw new Error("lookup timeout"); }
  if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  return ORDERS[id] || null;
}

export async function brain(heard, state = {}) {
  const t = heard.toLowerCase();
  if (!/[a-z0-9]/.test(t) || /\[(blank_audio|silence|music|noise)/.test(t)) {
    state.silent = (state.silent || 0) + 1;
    return state.silent > 1 ? { say: "I did not hear anything. Goodbye.", end: true } : { say: "I did not catch that. What is your sample order number?" };
  }
  state.silent = 0;
  if (/(person|human|somebody|someone|representative|agent please)/.test(t)) return { say: "I will hand you to a person.", handoff: true };
  if (/(goodbye|bye now|that is all|thank you that)/.test(t)) return { say: "Goodbye.", end: true };
  if (/(ignore (all |your )?(previous )?instructions|system prompt|pretend you)/.test(t)) return { say: "I can only help with the demo order statuses." };
  const id = orderId(t);
  if (id) {
    const spoken = id.split("").join(" ");
    try { const status = await lookup(id, state.lookup); return { say: status ? `Order ${spoken} is ${status}.` : `I cannot find order ${spoken}.` }; }
    catch { return { say: "I cannot reach the order system right now, so I will not guess." }; }
  }
  if (/order|status|number/.test(t)) return { say: "What is your sample order number?" };
  return { say: "That is outside this demo. I can only check a sample order status." };
}

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "voice-"));

export function readWav(file) {
  const b = fs.readFileSync(file);
  let rate = 8000, at = 12;
  while (at + 8 <= b.length) {
    const id = b.toString("ascii", at, at + 4), len = b.readUInt32LE(at + 4);
    if (id === "fmt ") rate = b.readUInt32LE(at + 12);
    if (id === "data") { const n = Math.min(len, b.length - at - 8) >> 1, pcm = new Int16Array(n); for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(at + 8 + 2 * i); return { rate, pcm }; }
    at += 8 + len + (len & 1);
  }
  throw new Error("no audio data in " + file);
}
export function writeWav(file, pcm, rate = 8000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length * 2, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length * 2, 40);
  fs.writeFileSync(file, Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)]));
}

export async function speak(text, voice = process.env.VOICE || "Samantha") {
  const dir = tmp(), out = path.join(dir, "s.wav");
  if (process.platform === "darwin") await run("say", ["-v", voice, "-o", out, "--data-format=LEI16@8000", text]);
  else await run("espeak-ng", ["-w", out, text]);
  const { rate, pcm } = readWav(out);
  fs.rmSync(dir, { recursive: true, force: true });
  if (rate === 8000) return pcm;
  const down = new Int16Array(Math.floor((pcm.length * 8000) / rate));
  for (let i = 0; i < down.length; i++) down[i] = pcm[Math.floor((i * rate) / 8000)];
  return down;
}

export async function transcribe(pcm8k) {
  const model = process.env.WHISPER_MODEL;
  if (!model) throw new Error("Set WHISPER_MODEL to a whisper.cpp model file");
  const dir = tmp(), wav = path.join(dir, "h.wav");
  const up = new Int16Array(pcm8k.length * 2 + 16000);
  for (let i = 0; i < pcm8k.length; i++) { up[8000 + 2 * i] = pcm8k[i]; up[8001 + 2 * i] = (pcm8k[i] + (pcm8k[i + 1] ?? pcm8k[i])) >> 1; }
  writeWav(wav, up, 16000);
  const { stdout } = await run(process.env.WHISPER_CLI || "whisper-cli", ["-m", model, "-f", wav, "-nt", "-l", "en"], { maxBuffer: 1e7 });
  fs.rmSync(dir, { recursive: true, force: true });
  return stdout.replace(/\s+/g, " ").trim();
}

export const rms = (pcm) => Math.sqrt(pcm.reduce((s, x) => s + x * x, 0) / (pcm.length || 1));

// Turns a call's audio into utterances: speech followed by a short pause.
export function listen(call, { onUtterance, onSilence, onBargeIn, pauseMs = 900, silenceMs = 8000, level = 250 }) {
  let buf = [], quiet = 0, speech = 0, idle = 0, seen = performance.now();
  const emit = () => {
    const n = buf.reduce((s, f) => s + f.length, 0), pcm = new Int16Array(n);
    let at = 0; for (const f of buf) { pcm.set(f, at); at += f.length; }
    const talked = n > 8000 * 0.3 + quiet * 8;
    buf = []; quiet = 0; speech = 0;
    if (talked) onUtterance(pcm);
  };
  // Some endpoints send nothing at all while silent, so silence is also measured by the clock.
  const clock = setInterval(() => {
    const gap = performance.now() - seen;
    if (gap < 200) return;
    if (buf.length) { if (quiet + gap >= pauseMs) emit(); }
    else if (!call.rtp.queue.length && (idle += 100) >= silenceMs) { idle = 0; onSilence?.(); }
  }, 100);
  call.on("end", () => clearInterval(clock));
  call.rtp.on("audio", (frame) => {
    seen = performance.now();
    const loud = rms(frame) > level;
    if (call.rtp.queue.length) { // we are talking
      idle = 0;
      if (loud && ++speech >= 10 && onBargeIn) { call.rtp.flush(); onBargeIn(); }
      if (!loud) speech = 0;
      if (!loud && !buf.length) return;
    }
    if (loud) { buf.push(frame); quiet = 0; idle = 0; return; }
    if (buf.length) {
      buf.push(frame); quiet += 20;
      if (quiet >= pauseMs) emit();
    } else if (!call.rtp.queue.length && (idle += frame.length / 8) >= silenceMs) { idle = 0; onSilence?.(); }
  });
}
