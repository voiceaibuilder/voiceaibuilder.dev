#!/usr/bin/env node
// Serves the page on this computer only, and runs the AI layer: speech to text, the rule brain, text to speech.
import http from "node:http";
import fs from "node:fs";
import * as esbuild from "esbuild";
import { brain, speak, transcribe, writeWav } from "../sip-agent/agent.mjs";
import { vcon } from "../sip-agent/vcon.mjs";

const here = (f) => new URL(f, import.meta.url);
export async function startServer(port = +(process.env.PORT || 8765)) {
  const bundle = (await esbuild.build({ entryPoints: [here("app.src.js").pathname], bundle: true, format: "esm", write: false, logLevel: "error" })).outputFiles[0].text;
  const state = {};
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const send = (type, body) => { res.writeHead(200, { "content-type": type }); res.end(body); };
    if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) { res.writeHead(403); return res.end(); }
    if (req.method === "GET" && url.pathname === "/") return send("text/html; charset=utf-8", fs.readFileSync(here("index.html")));
    if (req.method === "GET" && url.pathname === "/app.js") return send("text/javascript", bundle);
    if (req.method !== "POST" || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) { res.writeHead(404); return res.end(); }
    const chunks = []; let size = 0;
    for await (const c of req) { if ((size += c.length) > 2e6) { res.writeHead(413); return res.end(); } chunks.push(c); }
    const body = Buffer.concat(chunks);
    if (url.pathname === "/vcon") return send("application/json", JSON.stringify(vcon(JSON.parse(body), { subject: "Browser WebRTC test call", provenance: "browser starter kit" })));
    if (url.pathname === "/ai") {
      const pcm = new Int16Array(body.buffer.slice(body.byteOffset, body.byteOffset + body.length - (body.length % 2)));
      const heard = await transcribe(pcm), out = { heard };
      if (url.searchParams.get("speak") === "1") {
        out.say = (await brain(heard, state)).say;
        const file = `${process.env.TMPDIR || "/tmp"}/browser-say-${process.pid}.wav`;
        writeWav(file, await speak(out.say));
        out.audio = fs.readFileSync(file).toString("base64");
        fs.rmSync(file);
      }
      return send("application/json", JSON.stringify(out));
    }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  return server;
}
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  await startServer();
  console.log(`open http://127.0.0.1:${process.env.PORT || 8765}`);
}
