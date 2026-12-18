import test from "node:test";
import assert from "node:assert/strict";
import h3 from "./h3-ref2va.js";

const model = { upstreamModel: "unsloth-minimax-h3-ref2va-int8" };
const submit = (input) => h3.buildSubmitRequest({ model, input });

test("H3 sends every picture and the performance in order", () => {
  const prompt = "<Picture 1> <Audio 1> 우리 헤어지자.";
  const images = ["alice", "knight", "cafe", "watch"];
  const { fields, parts } = submit({ images, audios: ["acting"], duration: 8, prompt, aspect_ratio: "9:16" }).multipart;
  assert.deepEqual(parts, [
    ...images.map(fileRef => ({ name: "reference_images", fileRef })),
    { name: "reference_audios", fileRef: "acting" },
  ]);
  assert.equal(fields.model, model.upstreamModel);
  assert.equal(fields.prompt, prompt);
  assert.equal(fields.size, "544x960");
  assert.equal(fields.seconds, "8");
});

test("silent scene supports landscape without falling back to text-to-video", () => {
  const input = { prompt: "Rain", images: ["alley"], aspect_ratio: "16:9" };
  assert.equal(submit(input).multipart.fields.size, "960x544");
  assert.throws(() => submit({ ...input, images: [] }));
  assert.throws(() => submit({ ...input, images: Array(5).fill("x") }));
  assert.throws(() => submit({ ...input, audios: ["1","2"] }));
});

test("only the downloaded mp4 completes the task", () => {
  const task = h3.parseSubmitResponse({}, { body: { id: "one/two" } });
  const result = h3.parseQueryResponse({}, { body: { status: "completed" } });
  assert.equal(result.status, "running");
  const req = h3.buildQueryRequest({ task: { ...task, state: result.state } });
  assert.equal(req.path, "/v1/videos/one%2Ftwo/content");
  assert.equal(req.responseType, "binary");
  assert.equal(h3.parseQueryResponse({}, { asset: { id: 5 } }).status, "succeeded");
  assert.equal(h3.parseQueryResponse({}, { body: { status: "failed" } }).status, "failed");
});
