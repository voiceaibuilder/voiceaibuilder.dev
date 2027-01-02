import { UserAgent, Registerer, Inviter, SessionState } from "sip.js";

const $ = (id) => document.getElementById(id);
const events = [], turns = [];
const log = (event) => { events.push({ at: new Date().toISOString(), event }); $("log").textContent += event + "\n"; };
let ua, session, ctx, out, started, ended, stats = null;

// Replaceable connection point: send what the far end said somewhere, get text and speech back.
async function aiLayer(pcm, speak) {
  const res = await fetch(`ai?speak=${speak ? 1 : 0}`, { method: "POST", body: pcm.buffer });
  return res.json();
}
async function play(base64) {
  const buf = await ctx.decodeAudioData(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer);
  const node = ctx.createBufferSource();
  node.buffer = buf; node.connect(out); node.start();
}
// Cuts the far end's audio into utterances and passes each to the AI layer.
function listen(stream) {
  const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(2048, 1, 1), mute = ctx.createGain();
  mute.gain.value = 0;
  let parts = [], quiet = 0;
  proc.onaudioprocess = async (e) => {
    const x = e.inputBuffer.getChannelData(0), loud = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length) > 0.01;
    if (loud) { parts.push(x.slice()); quiet = 0; return; }
    if (!parts.length) return;
    parts.push(x.slice()); quiet += x.length / ctx.sampleRate;
    if (quiet < 0.9) return;
    const all = parts; parts = []; quiet = 0;
    const n = all.reduce((s, p) => s + p.length, 0), step = ctx.sampleRate / 8000, pcm = new Int16Array(Math.floor(n / step));
    let flat = new Float32Array(n), at = 0;
    for (const p of all) { flat.set(p, at); at += p.length; }
    for (let i = 0; i < pcm.length; i++) pcm[i] = Math.max(-1, Math.min(1, flat[Math.floor(i * step)])) * 32767;
    if (pcm.length < 8000) return;
    const t0 = performance.now(), answer = await aiLayer(pcm, $("ai").checked);
    turns.push({ who: "them", text: answer.heard, at: new Date().toISOString() });
    log("heard: " + answer.heard);
    if (answer.say && $("ai").checked) { turns.push({ who: "me", text: answer.say, at: new Date().toISOString(), ms: Math.round(performance.now() - t0) }); log("said: " + answer.say); await play(answer.audio); }
  };
  src.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
}

async function call() {
  ctx ||= new AudioContext(); await ctx.resume();
  out = ctx.createMediaStreamDestination();
  const ws = new URL($("ws").value), domain = ws.hostname;
  ua = new UserAgent({
    uri: UserAgent.makeURI(`sip:${$("user").value}@${domain}`),
    transportOptions: { server: $("ws").value },
    authorizationUsername: $("user").value, authorizationPassword: $("password").value,
    sessionDescriptionHandlerFactoryOptions: { peerConnectionConfiguration: { iceServers: [] }, iceGatheringTimeout: 1500 },
    logLevel: "error",
  });
  await ua.start();
  await new Registerer(ua).register({ requestDelegate: { onAccept: () => log("registered"), onReject: (r) => log("registration failed " + r.message.statusCode) } });
  session = new Inviter(ua, UserAgent.makeURI(`sip:${$("target").value}@${domain}`), { sessionDescriptionHandlerOptions: { constraints: { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false } } });
  session.stateChange.addListener(async (state) => {
    log("call " + state);
    if (state === SessionState.Established) {
      started = new Date().toISOString();
      const pc = session.sessionDescriptionHandler.peerConnection, sender = pc.getSenders().find((s) => s.track?.kind === "audio");
      if ($("ai").checked) await sender.replaceTrack(out.stream.getAudioTracks()[0]); // the AI layer is the voice
      const remote = new MediaStream(pc.getReceivers().map((r) => r.track));
      $("far").srcObject = remote; listen(remote);
      window.pollStats = setInterval(async () => { const s = [...(await pc.getStats()).values()]; const i = s.find((r) => r.type === "inbound-rtp"), o = s.find((r) => r.type === "outbound-rtp"); stats = { received: i?.packetsReceived || 0, lost: i?.packetsLost || 0, sent: o?.packetsSent || 0, jitterMs: (i?.jitter || 0) * 1000, micEnergy: s.find((r) => r.type === "media-source" && r.kind === "audio")?.totalAudioEnergy || 0, codec: s.find((r) => r.id === o?.codecId)?.mimeType }; }, 500);
    }
    if (state === SessionState.Terminated) { ended = new Date().toISOString(); clearInterval(window.pollStats); }
  });
  await session.invite({ requestDelegate: { onReject: (r) => log("rejected " + r.message.statusCode) } });
}
async function hangup() {
  if (!session) return;
  if (session.state === SessionState.Established) await session.bye();
  else if (session.state !== SessionState.Terminated) await session.cancel();
}
// The same vCon shape the server-side starter writes.
async function makeVcon() {
  const res = await fetch("vcon", { method: "POST", body: JSON.stringify({ role: "caller", started, ended, turns, rtp: stats, call: { log: events }, reason: "browser hangup" }) });
  return res.json();
}
$("call").onclick = () => call().catch((e) => log("error " + e.message));
$("hangup").onclick = () => hangup();
$("save").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(await makeVcon(), null, 2)], { type: "application/json" })); a.download = "call.vcon.json"; a.click(); };
window.lab = { events, turns, makeVcon, hangup, get stats() { return stats; }, get state() { return session?.state; } };
