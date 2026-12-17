import { test, expect } from "bun:test";
import { toAssetItems } from "@/utils/drama/assets";
import type { FlowNode } from "@/types";
import { dramaLabel } from "@/utils/drama/asset-labels";

test("자료 관리의 인물, 장소, 소품, 대본을 번역해도 원래 노드와 참조명은 유지된다", () => {
  const rows = [
    ["character", "인물", "雨日约会", "인물", "비 오는 날의 데이트"],
    ["character", "인물", "银甲骑士", "인물", "은빛 갑옷의 기사"],
    ["character", "인물", "屋檐幽灵", "인물", "처마 밑 유령"],
    ["scene", "카페 门口与屋檐", "雨天午后", "카페 입구와 처마", "비 오는 오후"],
    ["scene", "카페 室内窗边", "雨天午后", "카페 실내 창가", "비 오는 오후"],
    ["prop", "시계", "开启状态", "시계", "열린 상태"],
    ["prop", "케이크", "完整与分食状态", "케이크", "온전한 모습과 나눠 먹는 모습"],
    ["prop", "夏日", "원본", "夏日", "원본"],
  ];
  for (const [type, name, look, display, variant] of rows) {
    const label = name + " · " + look;
    const data = {
      kind: type === "character" ? type : "image",
      label,
      drama: { type, name, look, episodes: [1] },
      prompt: label,
    };
    const nodes = [{ id: "1", data }] as FlowNode[];
    const [item] = toAssetItems(nodes, {}, "ko-KR");
    expect([item.name, item.look]).toEqual([display, variant]);
    expect(item.label).toBe(label);
    expect(item.data).toBe(data);
    expect(data.prompt).toBe(label);
    expect(dramaLabel(label, "ko-KR")).toBe(display + " · " + variant);
    expect(toAssetItems(nodes)[0].look).toBe(look);
  }
  const nodes = [{ id: "2", data: { kind: "script", label: "第 1 集 · 序" } }] as FlowNode[];
  expect(toAssetItems(nodes, {}, "ko-KR")[0].name).toBe("1화 · 서막");
});
test("서버에서 붙인 그룹 및 제작 단계와 사용자 제목을 구분한다", () => {
  for (const [input, output] of [
    ["剧本资料（2）", "대본 자료 (2)"],
    ["第 01 集 · 片段制作", "1화 · 클립 제작"],
    ["故事板 · 第 1 集 · 01", "스토리보드 · 1화 · 01"],
    ["视频 · 第 12 集 · 02", "영상 · 12화 · 02"],
    ["我的故事板", "我的故事板"],
    ["序", "序"],
    ["雨日约会 프로젝트", "雨日约会 프로젝트"],
  ]) {
    expect(dramaLabel(input, "ko-KR")).toBe(output);
    expect(dramaLabel(input)).toBe(input);
  }
});
