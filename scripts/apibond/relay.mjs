import { createServer, request } from "node:http";
import { pipeline } from "node:stream";
import { randomUUID, timingSafeEqual } from "node:crypto";

const job = /^\/v1\/videos\/[A-Za-z0-9_-]+(?:\/content)?$/;

function error(res, status, message) {
  if (res.headersSent) return res.destroy();
  res
    .writeHead(status, { "content-type": "application/json" })
    .end(JSON.stringify({ error: { message } }));
}

/** Keep generated images inline. Studio's default URLs require separate authentication. */
async function jsonRequest(req, res, image) {
  const chunks = [];
  let bytes = 0;
  try {
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 65536) return error(res, 413, "생성 요청이 너무 큽니다.");
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (
      typeof body?.model !== "string" ||
      !body.model.trim() ||
      typeof body.prompt !== "string" ||
      !body.prompt.trim()
    )
      return error(res, 400, "모델과 장면 설명을 입력하세요.");
    if (!image) {
      if (body.model === "unsloth-ltx-2.5") {
        body.size ??= "768x512";
        body.steps ??= 4;
      }
      return Buffer.from(JSON.stringify(body));
    }
    if (body.model === "unsloth-flux2-klein-9b") {
      body.size ??= "1024x1024";
      body.n ??= 1;
      body.output_format ??= "png";
      if (body.size !== "1024x1024" || body.n !== 1 || body.output_format !== "png") {
        return error(res, 400, "이 모델은 1024×1024 PNG 이미지 한 장만 지원합니다.");
      }
    }
    return Buffer.from(JSON.stringify({ ...body, response_format: "b64_json" }));
  } catch {
    return error(res, 400, "생성 요청을 확인하세요.");
  }
}

// A cold start may outlive Sora's 60s POST deadline. After the upload finishes,
// acknowledge slow jobs locally and resolve their real IDs on subsequent polls.
function submitVideo(req, res, origin, headers, payload, waiting, { ackDelayMs = 8000, submitTimeoutMs = 600000 }) {
  if (waiting.size >= 1024) return error(res, 503, "영상 작업이 많습니다. 잠시 후 다시 시도해 주세요.");
  const id = "vcwait_" + randomUUID().replaceAll("-", "");
  const state = { status: "queued" };
  let timer, acknowledged = false, settled = false;
  const finish = (message, upstreamId) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    if (upstreamId) state.upstreamId = upstreamId;
    else if (acknowledged) {
      state.status = "failed";
      state.error = { message };
    } else if (message && !res.destroyed) {
      // Never return a retryable transport error for an uncertain submission.
      error(res, 422, message);
    }
  };
  const uncertain = "ApiBond에서 영상 작업 접수 여부를 확인하지 못했습니다. 다시 보내기 전에 작업 내역을 확인해 주세요.";
  const out = request(origin + "/v1/videos", {
    method: "POST", headers, signal: AbortSignal.timeout(submitTimeoutMs),
  }, async (up) => {
    try {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of up) {
        bytes += chunk.length;
        if (bytes > 1048576) return finish(uncertain);
        chunks.push(chunk);
      }
      const body = Buffer.concat(chunks);
      if (up.statusCode >= 300 && up.statusCode < 400) return finish(uncertain);
      if (!acknowledged) {
        finish();
        if (!res.destroyed) res.writeHead(up.statusCode, { "content-type": "application/json" }).end(body);
        return;
      }
      if (up.statusCode >= 400) return finish("ApiBond가 영상 요청을 처리하지 못했습니다. (HTTP " + up.statusCode + ")");
      const data = JSON.parse(body.toString("utf8"));
      const real = data.id ?? data.task_id;
      if (typeof real !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(real)) return finish(uncertain);
      finish(null, real);
    } catch {
      finish(uncertain);
    }
  });
  out.on("finish", () => {
    if (settled) return;
    timer = setTimeout(() => {
      if (settled || res.destroyed) return;
      acknowledged = true;
      waiting.set(id, state);
      setTimeout(() => waiting.delete(id), 2 * 3600000).unref();
      res.writeHead(202, { "content-type": "application/json" }).end(JSON.stringify({ id, status: "queued" }));
    }, ackDelayMs);
  });
  out.on("error", () => finish(uncertain));
  res.on("close", () => { if (!acknowledged && !settled) out.destroy(); });
  if (payload) out.end(payload);
  else pipeline(req, out, (err) => { if (err) finish(uncertain); });
}

function resolvePoll(path, res, waiting) {
  const [, , , id, suffix] = path.split("/");
  if (!id.startsWith("vcwait_")) return path;
  const state = waiting.get(id);
  if (state?.upstreamId) return "/v1/videos/" + state.upstreamId + (suffix ? "/content" : "");
  if (suffix) return error(res, 409, "아직 영상을 내려받을 수 없습니다.");
  const result = state ?? { status: "failed", error: { message: "영상 접수 기록이 만료되었습니다. ApiBond 작업 내역을 확인해 주세요." } };
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id, ...result }));
  return null;
}

/** Only relay Video Canvas media traffic. Never forward the channel key or follow redirects. */
export function createRelay(origin, token, options = {}) {
  const waiting = new Map();
  if (!token) throw new Error("Missing media channel key");
  const expected = Buffer.from("Bearer " + token);
  return createServer(async (req, res) => {
    let path = req.url;
    const auth = Buffer.from(req.headers.authorization ?? "");
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected))
      return error(res, 401, "인증에 실패했습니다.");
    const fail = () => error(res, 502, "ApiBond 서버에 연결할 수 없습니다.");
    if (req.method === "GET" && path === "/v1/models") {
      try {
        const result = await fetch(origin + path, {
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        });
        if (!result.ok) return fail();
        const data = (await result.json()).data
          .filter((m) => m.apibond?.apis?.some((api) => api === "videos" || api === "images"))
          .map(({ id }) => ({ id, object: "model" }));
        return res
          .writeHead(200, { "content-type": "application/json" })
          .end(JSON.stringify({ object: "list", data }));
      } catch {
        return fail();
      }
    }
    const image = req.method === "POST" && path === "/v1/images/generations";
    if (
      !(
        image ||
        (req.method === "POST" && path === "/v1/videos") ||
        (req.method === "GET" && job.test(path))
      )
    )
      return error(res, 404, "지원하지 않는 경로입니다.");
    const headers = {};
    for (const key of ["content-type", "content-length", "range"])
      if (req.headers[key]) headers[key] = req.headers[key];
    if (req.method === "GET") {
      path = resolvePoll(path, res, waiting);
      if (!path) return;
    }
    const json = image || (req.method === "POST" && !/^multipart\/form-data\b/i.test(headers["content-type"] ?? ""));
    const payload = json ? await jsonRequest(req, res, image) : null;
    if (json && !payload) return;
    if (payload) {
      headers["content-type"] = "application/json";
      headers["content-length"] = payload.length;
    }
    if (req.method === "POST" && !image) return submitVideo(req, res, origin, headers, payload, waiting, options);
    const out = request(origin + path, { method: req.method, headers }, (up) => {
      if (up.statusCode >= 300 && up.statusCode < 400) {
        up.destroy();
        return fail();
      }
      for (const key of ["content-type", "content-length", "content-range", "retry-after"])
        if (up.headers[key]) res.setHeader(key, up.headers[key]);
      res.writeHead(up.statusCode);
      pipeline(up, res, () => {});
    });
    out.setTimeout(image ? 600000 : 180000, () => out.destroy());
    out.on("error", fail);
    res.on("close", () => out.destroy());
    if (payload) out.end(payload);
    else pipeline(req, out, () => {});
  });
}

if (import.meta.main) {
  createRelay("http://host.docker.internal:18180", process.env.VC_APIBOND_TOKEN).listen(
    8181,
    "0.0.0.0",
  );
}
