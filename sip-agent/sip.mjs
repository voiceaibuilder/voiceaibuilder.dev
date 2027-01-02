// A small SIP endpoint over UDP with G.711 audio. No dependencies. For controlled test calls only.
import dgram from "node:dgram";
import dns from "node:dns/promises";
import crypto from "node:crypto";
import os from "node:os";
import { EventEmitter } from "node:events";

const rnd = (n = 8) => crypto.randomBytes(n).toString("hex");
const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");

// G.711 mu-law
export function ulawEncode(sample) {
  const sign = sample < 0 ? 0x80 : 0;
  let s = Math.min(Math.abs(sample), 32635) + 132, exp = 7;
  for (let mask = 0x4000; !(s & mask) && exp > 0; mask >>= 1) exp--;
  return ~(sign | (exp << 4) | ((s >> (exp + 3)) & 0x0f)) & 0xff;
}
export function ulawDecode(b) {
  b = ~b & 0xff;
  const t = (((b & 0x0f) << 3) + 132) << ((b & 0x70) >> 4);
  return b & 0x80 ? 132 - t : t - 132;
}

function parse(buf) {
  const text = buf.toString("utf8"), cut = text.indexOf("\r\n\r\n");
  const lines = text.slice(0, cut).split("\r\n"), headers = [];
  for (const l of lines.slice(1)) { const i = l.indexOf(":"); headers.push([l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]); }
  const short = { v: "via", f: "from", t: "to", i: "call-id", m: "contact", l: "content-length" };
  for (const h of headers) h[0] = short[h[0]] || h[0];
  const all = (n) => headers.filter((h) => h[0] === n).map((h) => h[1]);
  const m = { start: lines[0], all, get: (n) => all(n)[0], body: text.slice(cut + 4) };
  const res = /^SIP\/2\.0 (\d{3})/.exec(lines[0]);
  if (res) m.status = +res[1]; else m.method = lines[0].split(" ")[0];
  return m;
}
const uriOf = (h = "") => (/<([^>]+)>/.exec(h)?.[1] || h.split(";")[0]).trim();
const addrOf = (uri) => { const m = /sips?:(?:[^@]*@)?([^;:>]+)(?::(\d+))?/.exec(uri); return { host: m[1], port: +(m[2] || 5060) }; };

function digest(challenge, { method, uri, user, password }) {
  const p = Object.fromEntries([...challenge.matchAll(/(\w+)=(?:"([^"]*)"|([^,\s]+))/g)].map((m) => [m[1], m[2] ?? m[3]]));
  const ha1 = md5(`${user}:${p.realm}:${password}`), ha2 = md5(`${method}:${uri}`);
  const qop = p.qop && p.qop.split(",")[0].trim(), nc = "00000001", cnonce = rnd(6);
  const response = qop ? md5(`${ha1}:${p.nonce}:${nc}:${cnonce}:${qop}:${ha2}`) : md5(`${ha1}:${p.nonce}:${ha2}`);
  return `Digest username="${user}", realm="${p.realm}", nonce="${p.nonce}", uri="${uri}", response="${response}", algorithm=MD5` + (qop ? `, qop=${qop}, nc=${nc}, cnonce="${cnonce}"` : "") + (p.opaque ? `, opaque="${p.opaque}"` : "");
}

async function stun(sock, server) {
  const [host, port = 19302] = server.split(":");
  const req = Buffer.alloc(20); req.writeUInt16BE(1, 0); req.writeUInt32BE(0x2112a442, 4); crypto.randomBytes(12).copy(req, 8);
  return new Promise((resolve) => {
    const done = (v) => { clearTimeout(timer); sock.off("message", on); resolve(v); };
    const on = (b) => {
      if (b.length < 20 || b.readUInt16BE(0) !== 0x0101) return;
      for (let i = 20; i + 4 <= b.length; i += 4 + Math.ceil(b.readUInt16BE(i + 2) / 4) * 4) {
        if (b.readUInt16BE(i) !== 0x0020) continue;
        const p = b.readUInt16BE(i + 6) ^ 0x2112, ip = [0, 1, 2, 3].map((k) => b[i + 8 + k] ^ req[4 + k]).join(".");
        return done({ ip, port: p });
      }
    };
    const timer = setTimeout(() => done(null), 3000);
    sock.on("message", on); sock.send(req, +port, host);
  });
}

// One media stream: 20 ms PCMU frames. Impairments are applied to the packets this side sends.
class Rtp extends EventEmitter {
  constructor(impair = {}) {
    super();
    this.impair = { loss: 0, jitterMs: 0, delayMs: 0, ...impair };
    this.sock = dgram.createSocket("udp4");
    this.seq = crypto.randomInt(30000); this.ts = crypto.randomInt(1e6); this.ssrc = crypto.randomBytes(4);
    this.queue = []; this.stats = { sent: 0, dropped: 0, received: 0, lost: 0, jitterMs: 0, nonSilent: 0 };
    this.sock.on("message", (b, from) => this.#rx(b, from));
  }
  bind(port = 0) { return new Promise((r) => this.sock.bind(port, () => r(this.sock.address().port))); }
  #rx(b, from) {
    if (b.length < 12 || b[0] >> 6 !== 2 || (b[1] & 0x7f) !== 0) return;
    const seq = b.readUInt16BE(2), ts = b.readUInt32BE(4), now = performance.now();
    if (this.last) {
      const gap = (seq - this.last.seq + 65536) % 65536;
      if (gap > 1 && gap < 1000) this.stats.lost += gap - 1;
      const d = Math.abs(now - this.last.at - ((ts - this.last.ts) >>> 0) / 8);
      if (d < 2000) this.stats.jitterMs += (d - this.stats.jitterMs) / 16;
    }
    this.last = { seq, ts, at: now }; this.stats.received++;
    this.remote = from.port ? { host: from.address, port: from.port } : this.remote; // symmetric RTP
    const pcm = new Int16Array(b.length - 12);
    for (let i = 0; i < pcm.length; i++) pcm[i] = ulawDecode(b[12 + i]);
    this.emit("audio", pcm);
  }
  start() {
    let next = performance.now();
    const tick = () => {
      if (!this.running) return;
      while (performance.now() >= next) { this.#send(); next += 20; }
      this.timer = setTimeout(tick, Math.max(1, next - performance.now()));
    };
    this.running = true; tick();
  }
  #send() {
    if (!this.remote) return;
    const frame = this.queue.shift();
    const pkt = Buffer.alloc(172);
    pkt[0] = 0x80; pkt[1] = 0; pkt.writeUInt16BE(this.seq = (this.seq + 1) & 0xffff, 2);
    pkt.writeUInt32BE(this.ts = (this.ts + 160) >>> 0, 4); this.ssrc.copy(pkt, 8);
    for (let i = 0; i < 160; i++) pkt[12 + i] = frame ? ulawEncode(frame[i] || 0) : 0xff;
    if (frame) { this.stats.nonSilent++; if (!this.queue.length) this.emit("played"); }
    if (Math.random() < this.impair.loss) { this.stats.dropped++; return; }
    const { host, port } = this.remote;
    const out = () => { if (this.running) { this.sock.send(pkt, port, host); this.stats.sent++; } };
    const wait = this.impair.delayMs + Math.random() * this.impair.jitterMs;
    wait ? setTimeout(out, wait) : out();
  }
  play(pcm8k) { for (let i = 0; i < pcm8k.length; i += 160) this.queue.push(pcm8k.subarray(i, i + 160)); }
  flush() { this.queue.length = 0; }
  stop() { if (this.closed) return; this.closed = true; this.running = false; clearTimeout(this.timer); setTimeout(() => this.sock.close(), 200); }
}

export class Call extends EventEmitter {
  constructor(phone, o) { super(); Object.assign(this, o); this.phone = phone; this.state = "new"; this.log = []; }
  note(event) { this.log.push({ at: new Date().toISOString(), event }); this.emit("note", event); }
  async hangup() {
    if (this.state === "ended") return;
    if (this.state === "answered") await this.phone.inDialog(this, "BYE");
    else if (!this.incoming) this.phone.cancel(this);
    this.end("local hangup");
  }
  end(reason) {
    if (this.state === "ended") return;
    this.state = "ended"; this.endReason = reason; this.note(`ended: ${reason}`);
    this.rtp.stop(); this.emit("end", reason);
  }
}

export class Phone extends EventEmitter {
  // server "host:port" registers there; without it this is a direct endpoint on the local network.
  constructor({ user = "agent", password, server, host, port = 0, stunServer, impair, codec = 0, name } = {}) {
    super(); Object.assign(this, { user, password, server, host, port, stunServer, impair, codec, name });
    this.sock = dgram.createSocket("udp4"); this.calls = new Map(); this.waiting = new Map(); this.trace = [];
    this.sock.on("message", (b, from) => this.#rx(b, from));
  }
  async start() {
    await new Promise((r) => this.sock.bind(this.port, r));
    this.port = this.sock.address().port;
    if (this.server) {
      const [h, p = 5060] = this.server.split(":");
      this.peer = { host: (await dns.lookup(h, 4)).address, port: +p };
      this.host ||= await new Promise((r) => { const s = dgram.createSocket("udp4"); s.connect(this.peer.port, this.peer.host, () => { const a = s.address().address; s.close(); r(a); }); });
    }
    this.host ||= Object.values(os.networkInterfaces()).flat().find((i) => i.family === "IPv4" && !i.internal)?.address || "127.0.0.1";
    this.public = { host: this.host, port: this.port };
    return this;
  }
  get aor() { return `sip:${this.user}@${this.server || `${this.host}:${this.port}`}`; }
  #contact() { return `<sip:${this.user}@${this.public.host}:${this.public.port}>`; }
  #via(branch) { return `SIP/2.0/UDP ${this.public.host}:${this.public.port};rport;branch=${branch}`; }
  #send(text, to) { this.trace.push(`${Math.round(performance.now())}ms -> ${text.split("\r\n")[0]}`); try { this.sock.send(text, to.port, to.host); } catch {} } // a retry can fire after close()
  #message(start, headers, body = "") {
    return [start, ...headers.map(([k, v]) => `${k}: ${v}`), "User-Agent: voice-ai-starter", ...(body ? ["Content-Type: application/sdp"] : []), `Content-Length: ${Buffer.byteLength(body)}`, "", body].join("\r\n");
  }
  // Sends a request and resolves with the final response, retransmitting until something comes back.
  #request(method, uri, headers, body, to, onProvisional, timeoutMs = 32000) {
    const branch = "z9hG4bK" + rnd(), callId = headers.find((h) => h[0] === "Call-ID")[1], cseq = headers.find((h) => h[0] === "CSeq")[1];
    const text = this.#message(`${method} ${uri} SIP/2.0`, [["Via", this.#via(branch)], ["Max-Forwards", "70"], ...headers], body);
    return new Promise((resolve) => {
      const key = `${callId} ${cseq}`;
      let wait = 500, retry;
      const again = () => { this.#send(text, to); retry = setTimeout(again, (wait = Math.min(wait * 2, 4000))); };
      const done = (res) => { clearTimeout(retry); clearTimeout(limit); this.waiting.delete(key); resolve(res); };
      const limit = setTimeout(() => done({ status: 408, get: () => "", all: () => [] }), timeoutMs);
      this.waiting.set(key, (res) => { clearTimeout(retry); if (res.status < 200) onProvisional?.(res); else done(res); });
      again(); this.lastBranch = branch;
    });
  }
  async register(expires = 120) {
    const uri = `sip:${this.server}`, callId = this.regCallId ||= rnd();
    let auth, header = "Authorization";
    for (let cseq = 1; cseq < 4; cseq++) {
      this.regSeq = (this.regSeq || 0) + 1;
      const res = await this.#request("REGISTER", uri, [["From", `<${this.aor}>;tag=${this.regTag ||= rnd(4)}`], ["To", `<${this.aor}>`], ["Call-ID", callId], ["CSeq", `${this.regSeq} REGISTER`], ["Contact", this.#contact()], ["Expires", String(expires)], ...(auth ? [[header, auth]] : [])], "", this.peer, null, 10000);
      this.#learn(res);
      if (res.status === 200) {
        this.registered = expires > 0;
        clearTimeout(this.refresh);
        if (expires) this.refresh = setTimeout(() => this.register(expires), (expires - 20) * 1000);
        return res.status;
      }
      if (res.status !== 401 && res.status !== 407) return res.status;
      if (auth && cseq > 2) return res.status;
      header = res.status === 407 ? "Proxy-Authorization" : "Authorization";
      auth = digest(res.get(res.status === 407 ? "proxy-authenticate" : "www-authenticate"), { method: "REGISTER", uri, user: this.user, password: this.password });
    }
    return 401;
  }
  #learn(res) {
    const via = res.get("via") || "", ip = /received=([\d.]+)/.exec(via)?.[1], port = /rport=(\d+)/.exec(via)?.[1];
    if (ip || port) this.public = { host: ip || this.public.host, port: +(port || this.public.port) };
  }
  async #media(call) {
    call.rtp = new Rtp(this.impair);
    const port = await call.rtp.bind();
    call.media = { host: this.public.host, port };
    if (this.stunServer) { const m = await stun(call.rtp.sock, this.stunServer); if (m) call.media = { host: m.ip, port: m.port }; }
  }
  #sdp(call) {
    const name = this.codec === 0 ? "PCMU" : "PCMA";
    return ["v=0", `o=- ${Date.now()} 1 IN IP4 ${call.media.host}`, "s=voice-ai-starter", `c=IN IP4 ${call.media.host}`, "t=0 0", `m=audio ${call.media.port} RTP/AVP ${this.codec}`, `a=rtpmap:${this.codec} ${name}/8000`, "a=sendrecv", ""].join("\r\n");
  }
  #offer(sdp) {
    const host = /c=IN IP4 ([\d.]+)/.exec(sdp)?.[1], m = /m=audio (\d+) \S+ ([\d ]+)/.exec(sdp);
    return m && { host, port: +m[1], codecs: m[2].trim().split(" ").map(Number) };
  }
  async dial(target, { ringMs = 30000, display } = {}) {
    const uri = target.startsWith("sip:") ? target : `sip:${target}@${this.server}`;
    const to = this.server && !target.startsWith("sip:") ? this.peer : addrOf(uri);
    const call = new Call(this, { incoming: false, id: rnd(), uri, dest: to, localTag: rnd(4), cseq: 1, from: `${display ? `"${display}" ` : ""}<${this.aor}>`, remoteParty: uri });
    await this.#media(call);
    this.calls.set(call.id, call);
    call.note(`INVITE ${uri.replace(/@.*/, "")}`);
    call.done = (async () => {
      let auth, header;
      const timer = setTimeout(() => { if (call.state !== "answered") { this.cancel(call); call.end("no answer"); } }, ringMs);
      for (let attempt = 0; attempt < 3; attempt++) {
        const headers = [["From", `${call.from};tag=${call.localTag}`], ["To", `<${uri}>`], ["Call-ID", call.id], ["CSeq", `${call.cseq} INVITE`], ["Contact", this.#contact()], ["Allow", "INVITE, ACK, CANCEL, BYE, OPTIONS"], ...(auth ? [[header, auth]] : [])];
        const res = await this.#request("INVITE", uri, headers, this.#sdp(call), to, (p) => { call.state = "ringing"; call.branch = this.lastBranch; if (p.status === 180 || p.status === 183) call.note(String(p.status)); }, ringMs + 2000);
        if (call.state === "ended") break;
        if (res.status >= 300) this.#send(this.#message(`ACK ${uri} SIP/2.0`, [["Via", this.#via(this.lastBranch)], ["Max-Forwards", "70"], ["From", `${call.from};tag=${call.localTag}`], ["To", res.get("to") || `<${uri}>`], ["Call-ID", call.id], ["CSeq", `${call.cseq} ACK`]]), to);
        if ((res.status === 401 || res.status === 407) && this.password && !auth) {
          header = res.status === 407 ? "Proxy-Authorization" : "Authorization";
          auth = digest(res.get(res.status === 407 ? "proxy-authenticate" : "www-authenticate"), { method: "INVITE", uri, user: this.user, password: this.password });
          call.cseq++; continue;
        }
        if (res.status === 200) {
          call.toHeader = res.get("to"); call.remoteUri = uriOf(res.get("contact")) || uri; call.routes = res.all("record-route").reverse();
          const offer = this.#offer(res.body);
          call.state = "answered"; call.ok = res; this.#ack(call);
          call.rtp.remote = { host: offer.host, port: offer.port }; call.codec = offer.codecs[0];
          call.note("200 answered"); call.rtp.start(); call.emit("answer");
        } else call.end(`${res.status}`);
        break;
      }
      clearTimeout(timer);
      return call.state;
    })();
    return call;
  }
  #nextHop(call) {
    if (this.server) return this.peer;
    return call.remoteUri ? addrOf(call.routes?.[0] ? uriOf(call.routes[0]) : call.remoteUri) : call.dest;
  }
  #ack(call) {
    this.#send(this.#message(`ACK ${call.remoteUri} SIP/2.0`, [["Via", this.#via("z9hG4bK" + rnd())], ["Max-Forwards", "70"], ...call.routes.map((r) => ["Route", r]), ["From", `${call.from};tag=${call.localTag}`], ["To", call.toHeader], ["Call-ID", call.id], ["CSeq", `${call.cseq} ACK`]]), this.#nextHop(call));
  }
  cancel(call) {
    if (call.incoming || !call.branch) return;
    this.#send(this.#message(`CANCEL ${call.uri} SIP/2.0`, [["Via", this.#via(call.branch)], ["Max-Forwards", "70"], ["From", `${call.from};tag=${call.localTag}`], ["To", `<${call.uri}>`], ["Call-ID", call.id], ["CSeq", `${call.cseq} CANCEL`]]), call.dest);
  }
  async inDialog(call, method) {
    const from = call.incoming ? `${call.toHeader}` : `${call.from};tag=${call.localTag}`;
    const to = call.incoming ? call.fromHeader : call.toHeader;
    const res = await this.#request(method, call.remoteUri, [...(call.routes || []).map((r) => ["Route", r]), ["From", from], ["To", to], ["Call-ID", call.id], ["CSeq", `${++call.cseq} ${method}`]], "", this.#nextHop(call), null, 4000);
    call.note(`${method} -> ${res.status}`);
    return res.status;
  }
  #reply(req, status, reason, from, extra = [], body = "", toTag) {
    let to = req.get("to");
    if (toTag && !/;tag=/.test(to)) to += `;tag=${toTag}`;
    const vias = req.all("via").map((v, i) => ["Via", i ? v : v.replace(/;rport(?=;|$)/, `;rport=${from.port};received=${from.address}`)]);
    const text = this.#message(`SIP/2.0 ${status} ${reason}`, [...vias, ...req.all("record-route").map((r) => ["Record-Route", r]), ["From", req.get("from")], ["To", to], ["Call-ID", req.get("call-id")], ["CSeq", req.get("cseq")], ...extra], body);
    this.#send(text, { host: from.address, port: from.port });
    return { text, to };
  }
  async #rx(buf, from) {
    if (buf.length < 20 || buf[0] < 0x41) return;
    const m = parse(buf), id = m.get("call-id");
    this.trace.push(`${Math.round(performance.now())}ms <- ${m.start}`);
    if (m.status) {
      const w = this.waiting.get(`${id} ${m.get("cseq")}`);
      if (w) return w(m);
      const call = this.calls.get(id); // retransmitted 200 to our INVITE
      if (call && m.status === 200 && /INVITE/.test(m.get("cseq")) && call.state === "answered") this.#ack(call);
      return;
    }
    const call = this.calls.get(id);
    if (m.method === "OPTIONS") return void this.#reply(m, 200, "OK", from);
    if (m.method === "BYE") { this.#reply(m, 200, "OK", from); return call?.end("remote hangup"); }
    if (m.method === "CANCEL") { this.#reply(m, 200, "OK", from); if (call && call.state !== "answered") { this.#reply(call.invite, 487, "Request Terminated", from, [], "", call.localTag); call.end("cancelled"); } return; }
    if (m.method === "ACK") { if (call) { clearInterval(call.retrans); call.note("ACK"); } return; }
    if (m.method !== "INVITE") return void this.#reply(m, 405, "Method Not Allowed", from);
    if (call) { if (call.okText && call.state === "answered") this.#send(call.okText, { host: from.address, port: from.port }); return; }
    const inbound = new Call(this, { incoming: true, id, invite: m, source: from, localTag: rnd(4), cseq: 1, fromHeader: m.get("from"), remoteUri: uriOf(m.get("contact")), routes: m.all("record-route"), remoteParty: uriOf(m.get("from")) });
    this.calls.set(id, inbound);
    this.#reply(m, 100, "Trying", from);
    const offer = this.#offer(m.body);
    if (!offer || !offer.codecs.includes(this.codec)) { this.#reply(m, 488, "Not Acceptable Here", from, [], "", inbound.localTag); inbound.rtp = { stop() {} }; inbound.end("488 no common codec"); return void this.emit("rejected", inbound); }
    await this.#media(inbound);
    inbound.rtp.remote = { host: offer.host, port: offer.port }; inbound.codec = this.codec;
    inbound.note("INVITE received");
    inbound.ringing = () => { this.#reply(m, 180, "Ringing", from, [], "", inbound.localTag); inbound.state = "ringing"; inbound.note("180"); };
    inbound.reject = (status = 486, reason = "Busy Here") => { this.#reply(m, status, reason, from, [], "", inbound.localTag); inbound.end(String(status)); };
    inbound.answer = () => {
      const sent = this.#reply(m, 200, "OK", from, [["Contact", this.#contact()]], this.#sdp(inbound), inbound.localTag);
      inbound.okText = sent.text; inbound.toHeader = sent.to; inbound.state = "answered"; inbound.note("200 answered");
      let n = 0; inbound.retrans = setInterval(() => (++n > 6 ? clearInterval(inbound.retrans) : this.#send(sent.text, { host: from.address, port: from.port })), 1000);
      inbound.on("end", () => clearInterval(inbound.retrans));
      inbound.rtp.start(); inbound.emit("answer");
    };
    this.emit("call", inbound);
  }
  async close() {
    for (const c of this.calls.values()) await c.hangup();
    if (this.registered) await this.register(0);
    clearTimeout(this.refresh);
    setTimeout(() => this.sock.close(), 100);
  }
}
