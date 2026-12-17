import { expect, test } from "bun:test";
import { mapTimeline, toTimelineBody } from "@/api/drama/timeline";
import { emptyTimeline } from "@/components/timeline-editor/model";
import { trackDisplayName } from "@/components/timeline-editor/track-name";

test("서버 기본값, 기존 저장본, 새 타임라인의 트랙 이름은 화면에만 한국어로 표시한다", () => {
  const tracks = emptyTimeline().tracks;
  const labels = ["자막", "중첩", "메인 트랙", "더빙", "BGM"];
  expect(tracks.map((t) => trackDisplayName(t, "ko-KR"))).toEqual(labels);
  for (const revision of [0, 4]) {
    const timeline = mapTimeline({
      tracks: [
        { id: "text1", kind: "text", name: "字幕", clips: [] },
        { id: "overlay1", kind: "overlay", name: "叠加", clips: [] },
        { id: "main", kind: "main", name: "主轨", clips: [] },
        { id: "voice1", kind: "audio", role: "voice", name: "配音", clips: [] },
        { id: "music1", kind: "audio", role: "music", name: "BGM", clips: [] },
      ],
      revision,
      changes: [],
      imports: [],
      assets: [],
      invalid_clip_ids: [],
      removed_segment_ids: [],
    });
    expect(timeline.tracks.map((t) => trackDisplayName(t, "ko-KR"))).toEqual(labels);
    expect(toTimelineBody(timeline, revision).tracks.map((t) => t.name)).toEqual([
      "字幕",
      "叠加",
      "主轨",
      "配音",
      "BGM",
    ]);
  }
});

test("다른 종류의 트랙과 사용자가 지정한 이름을 유지한다", () => {
  const voice = emptyTimeline().tracks.find((t) => t.id === "voice1")!;
  expect(trackDisplayName(voice)).toBe("配音");
  for (const name of ["配音 2", "主轨", "내 목소리", "더빙", "音乐", "constructor"]) {
    expect(trackDisplayName({ ...voice, name }, "ko-KR")).toBe(name);
  }
  expect(trackDisplayName({ ...voice, name: "音频" }, "ko-KR")).toBe("오디오");
  expect(trackDisplayName({ ...voice, name: "音效", role: "sfx" }, "ko-KR")).toBe("음향 효과");
  expect(trackDisplayName({ ...voice, role: "music" }, "ko-KR")).toBe("配音");
});
