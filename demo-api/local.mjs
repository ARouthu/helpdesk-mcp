// Runs the demo's AI backend on your own computer, for testing. No installs needed.
//
//   $env:ANTHROPIC_API_KEY = "your key"     (PowerShell; the key stays in this terminal only)
//   node demo-api/local.mjs
//
// Then double-click demo/index.html. Press Ctrl+C here to stop.

import http from "node:http";
import worker from "./worker.js";

const key = process.env.ANTHROPIC_API_KEY;
if (!key) {
  console.error('Set your key first, in this same terminal:  $env:ANTHROPIC_API_KEY = "your key"');
  process.exit(1);
}

http
  .createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks);
    const request = new Request(`http://localhost:8787${req.url}`, { method: req.method, headers: req.headers, body });
    const response = await worker.fetch(request, { ANTHROPIC_API_KEY: key });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  })
  .listen(8787, "127.0.0.1", () => console.log("AI backend running. Now double-click demo/index.html. (Ctrl+C to stop)"));
