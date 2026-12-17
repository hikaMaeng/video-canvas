import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "node:http";
import { createRelay } from "./relay.mjs";

test("restrict access to local media routes and preserve video data", async (t) => {
  const calls = [];
  const mock = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    calls.push([req.url, req.headers.authorization, Buffer.concat(chunks)]);
    if (req.url === "/v1/models") {
      res.end(
        JSON.stringify({
          data: [
            { id: "text", apibond: { apis: ["chat"] } },
            { id: "movie", apibond: { apis: ["videos"] } },
            { id: "photo", apibond: { apis: ["images"] } },
          ],
        }),
      );
    } else if (req.url.endsWith("/content")) {
      res.setHeader("content-type", "video/mp4");
      res.end(Buffer.from([0, 255, 0, 1]));
    } else if (req.method === "POST") {
      res.writeHead(202).end('{"id":"video_test","status":"queued"}');
    } else {
      res.end('{"id":"video_test","status":"completed"}');
    }
  });
  const listen = async (server) => {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    return "http://127.0.0.1:" + server.address().port;
  };
  const url = await listen(createRelay(await listen(mock), "test-secret"));
  const call = (path, method = "GET", body) =>
    fetch(url + path, { method, body, headers: { Authorization: "Bearer test-secret" } });
  assert.equal((await fetch(url + "/v1/models")).status, 401);
  for (const path of [
    "/admin",
    "/v1/chat/completions",
    "/v1/videos/x%2fadmin",
    "/v1/videos/x?x=1",
  ]) {
    assert.equal((await call(path)).status, 404);
  }
  assert.equal((await call("/v1/videos/x", "DELETE")).status, 404);
  assert.equal(calls.length, 0);
  assert.deepEqual(
    (await (await call("/v1/models")).json()).data.map((m) => m.id),
    ["movie", "photo"],
  );
  const body = JSON.stringify({ model: "movie", prompt: "여름 바다" });
  assert.equal((await call("/v1/videos", "POST", body)).status, 202);
  assert.equal(calls.at(-1)[2].toString(), body);
  const ltx = { model: "unsloth-ltx-2.5", prompt: "등대", seconds: "2" };
  const sendLtx = (params) => call("/v1/videos", "POST", JSON.stringify(params));
  await sendLtx(ltx);
  assert.deepEqual(JSON.parse(calls.at(-1)[2]), { ...ltx, size: "768x512", steps: 4 });
  const explicit = { ...ltx, size: "1280x704", steps: 8 };
  await sendLtx(explicit);
  assert.deepEqual(JSON.parse(calls.at(-1)[2]), explicit);
  const form = new FormData();
  form.append("model", "movie");
  form.append("input_reference", new Blob([new Uint8Array([1, 0, 255])]), "frame.png");
  assert.equal((await call("/v1/videos", "POST", form)).status, 202);
  assert.ok(calls.at(-1)[2].includes(Buffer.from([1, 0, 255])));
  assert.equal((await (await call("/v1/videos/video_test")).json()).status, "completed");
  const video = await call("/v1/videos/video_test/content");
  assert.equal(video.headers.get("content-type"), "video/mp4");
  assert.deepEqual([...new Uint8Array(await video.arrayBuffer())], [0, 255, 0, 1]);
  assert.ok(calls.every((c) => c[1] === undefined));
});

test("request inline images from ApiBond without passing channel credentials", async (t) => {
  const seen = [];
  const upstream = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const data = Buffer.concat(chunks);
    seen.push({
      url: req.url,
      method: req.method,
      body: JSON.parse(data),
      auth: req.headers.authorization,
      bytes: data.length,
      length: req.headers["content-length"],
    });
    res
      .writeHead(200, { "content-type": "application/json" })
      .end('{"data":[{"b64_json":"cG5n"}]}');
  });
  const listen = async (server) => {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    return "http://127.0.0.1:" + server.address().port;
  };
  const url = await listen(createRelay(await listen(upstream), "test-secret"));
  const endpoint = "/v1/images/generations";
  const post = (body, path = endpoint) =>
    fetch(url + path, {
      method: "POST",
      headers: { authorization: "Bearer test-secret", "content-type": "application/json" },
      body,
    });
  assert.equal((await fetch(url + endpoint, { method: "POST" })).status, 401);
  assert.equal((await post("{}", "/v1/images/edits")).status, 404);
  assert.equal((await post("{")).status, 400);
  assert.equal((await post('{"prompt":"missing"}')).status, 400);
  assert.equal((await post("a".repeat(65537))).status, 413);
  const body = { model: "photo", prompt: "제주의 여름 바다", size: "1024x1024" };
  const response = await post(JSON.stringify(body));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data[0].b64_json, "cG5n");
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0].body, { ...body, response_format: "b64_json" });
  assert.equal(seen[0].url, endpoint);
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].auth, undefined);
  assert.equal(Number(seen[0].length), seen[0].bytes);
  const klein = { model: "unsloth-flux2-klein-9b", prompt: "등대" };
  await post(JSON.stringify(klein));
  assert.deepEqual(seen[1].body, {
    ...klein, size: "1024x1024", output_format: "png", n: 1, response_format: "b64_json",
  });
  assert.equal((await post(JSON.stringify({ ...klein, size: "768x768" }))).status, 400);
  assert.equal(seen.length, 2);
});

test("slow video submission stays pollable, never resubmits, and streams the real content", async (t) => {
  const calls = [];
  let pending;
  const server = createServer(async (req, res) => {
    calls.push(req.method + " " + req.url);
    if (req.method === "POST") {
      for await (const chunk of req) assert.ok(chunk.length);
      pending = res;
    } else if (req.url === "/v1/videos/movie_123/content") {
      res.writeHead(200, { "content-type": "video/mp4" }).end(Buffer.from([1, 0, 3]));
    } else if (req.url === "/v1/videos/movie_123") {
      res.end(JSON.stringify({ id: "movie_123", status: "completed" }));
    } else res.writeHead(404).end();
  });
  const listen = async (s) => {
    await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
    t.after(() => { s.closeAllConnections(); s.close(); });
    return "http://127.0.0.1:" + s.address().port;
  };
  const relay = createRelay(await listen(server), "local-test", { ackDelayMs: 15, submitTimeoutMs: 2000 });
  const base = await listen(relay);
  const call = (path, body) => fetch(base + "/v1/videos" + path, {
    method: body ? "POST" : "GET", body,
    signal: AbortSignal.timeout(1200),
    headers: { Authorization: "Bearer local-test" },
  });
  async function queue() {
    const response = await call("", '{"model":"demo","prompt":"노을"}');
    assert.equal(response.status, 202);
    const job = await response.json();
    assert.match(job.id, /^vcwait_[a-f0-9]+$/);
    assert.equal(job.status, "queued");
    return "/" + job.id;
  }
  async function waitFor(path, expected) {
    const until = Date.now() + 2000;
    while (Date.now() < until) {
      const status = await (await call(path)).json();
      if (status.status === expected) return status;
      await new Promise((r) => setTimeout(r, 10));
    }
    assert.fail("video did not reach " + expected);
  }
  const path = await queue();
  assert.equal((await (await call(path)).json()).status, "queued");
  assert.equal((await call(path + "/content")).status, 409);
  pending.writeHead(202).end('{"id":"movie_123","status":"queued"}');
  await waitFor(path, "completed");
  assert.deepEqual([...new Uint8Array(await (await call(path + "/content")).arrayBuffer())], [1, 0, 3]);
  assert.equal(calls.filter((c) => c.startsWith("POST")).length, 1);
  const rejected = await queue();
  pending.writeHead(500).end('{"error":{"message":"private"}}');
  const failure = await waitFor(rejected, "failed");
  assert.doesNotMatch(failure.error.message, /private/);
  const malformed = await queue();
  pending.end('{"id":"../models"}');
  await waitFor(malformed, "failed");
  assert.equal(calls.filter((c) => c.startsWith("POST")).length, 3);
  assert.equal(calls.some((c) => c.includes("models")), false);
});
