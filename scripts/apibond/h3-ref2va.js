// Video Canvas v1 plugin for the local ApiBond / Unsloth H3 Ref2VA endpoint.
module.exports = {
  meta: {
    apiVersion: 1,
    key: "apibond-h3-ref",
    name: "MiniMax H3 Ref2VA",
    version: "1.0.0",
    vendor: "apibond",
    description: "인물과 장소 이미지 및 연기 음성을 함께 보내 영상을 생성합니다.",
    auth: { type: "bearer" },
    endpoints: { video: { mode: "async", method: "POST", path: "/v1/videos" } },
    poll: { firstDelay: 10, interval: 8, maxInterval: 25, jitter: 0.2 },
  },

  buildSubmitRequest: function (ctx) {
    var input = ctx.input || {};
    var images = input.images || [];
    var audio = input.audios || [];
    if (!Array.isArray(images) || !images.length || images.length > 4) {
      throw new Error("참조 이미지를 1~4장 선택하세요.");
    }
    if (!Array.isArray(audio) || audio.length > 1) {
      throw new Error("연기 음성은 한 파일로 선택하세요.");
    }
    var parts = images.map(function (image) {
      return { name: "reference_images", fileRef: image };
    });
    if (audio.length) parts.push({ name: "reference_audios", fileRef: audio[0] });
    var fields = {
      model: ctx.model.upstreamModel,
      prompt: input.prompt,
      seconds: String(input.duration || 8),
      size: input.aspect_ratio === "16:9" ? "960x544" : "544x960",
      steps: "4",
      guidance: "1",
    };
    return { method: "POST", path: "/v1/videos", multipart: { fields: fields, parts: parts }, timeout: 120 };
  },

  parseSubmitResponse: function (ctx, resp) {
    var body = resp.body || {};
    if (!body.id) return { immediate: failure(body) };
    return { providerTaskId: String(body.id) };
  },

  buildQueryRequest: function (ctx) {
    var path = "/v1/videos/" + encodeURIComponent(ctx.task.providerTaskId);
    if (ctx.task.state && ctx.task.state.ready) {
      return { method: "GET", path: path + "/content", responseType: "binary", timeout: 120 };
    }
    return { method: "GET", path: path, timeout: 30 };
  },

  parseQueryResponse: function (ctx, resp) {
    if (resp.asset && resp.asset.id) {
      return { status: "succeeded", progress: 100, outputs: [{ type: "asset" }] };
    }
    var body = resp.body || {};
    if (body.status === "completed" || body.status === "succeeded") {
      return { status: "running", progress: 99, state: { ready: true } };
    }
    if (/^(failed|cancelled|canceled|expired|error)$/.test(body.status)) return failure(body);
    return {
      status: body.status === "queued" ? "queued" : "running",
      progress: Math.max(0, Math.min(99, parseFloat(body.progress) || 0)),
    };
  },

  buildCheckRequest: function () {
    return { method: "GET", path: "/v1/models", timeout: 15 };
  },
};

function failure(body) {
  var err = body.error || {};
  var reason = typeof err === "string" ? err : err.message;
  return { status: "failed", error: { class: "terminal", message: reason || "H3 영상 생성에 실패했습니다." } };
}
