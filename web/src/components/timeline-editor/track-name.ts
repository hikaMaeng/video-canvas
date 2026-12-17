import type { EditorTrack } from "./types";

/** Match default names by track type. Keep the original name on the timeline for saving. */
const defaults: Readonly<
  Record<string, Pick<EditorTrack, "kind" | "name"> & Partial<Pick<EditorTrack, "role">>>
> = {
  主轨: { kind: "main", name: "메인 트랙" },
  字幕: { kind: "text", name: "자막" },
  叠加: { kind: "overlay", name: "중첩" },
  配音: { kind: "audio", role: "voice", name: "더빙" },
  音效: { kind: "audio", role: "sfx", name: "음향 효과" },
  音频: { kind: "audio", name: "오디오" },
};

export function trackDisplayName(track: EditorTrack, locale = "zh-CN"): string {
  if (locale !== "ko-KR" || !Object.hasOwn(defaults, track.name)) return track.name;
  const label = defaults[track.name];
  if (track.kind !== label.kind || (label.role && label.role !== track.role)) return track.name;
  return label.name;
}
