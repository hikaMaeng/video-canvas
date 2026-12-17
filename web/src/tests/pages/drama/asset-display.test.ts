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
    ["scene", "首尔 익선동 韩屋 咖啡馆 前 巷口", "", "서울 익선동 한옥 카페 앞 골목 입구", ""],
    ["scene", "韩屋 咖啡馆 内 窗边", "", "한옥 카페 실내 창가", ""],
    ["scene", "韩屋咖啡馆内窗边", "", "한옥 카페 실내 창가", ""],
    ["scene", "서촌书店门口", "", "서촌 서점 입구", ""],
    ["scene", "Maple 公园 入口", "", "Maple 공원 입구", ""],
    ["scene", "前田 内田", "", "前田 内田", ""],
    ["prop", "시계", "开启状态", "시계", "열린 상태"],
    ["prop", "케이크", "完整与分食状态", "케이크", "온전한 모습과 나눠 먹는 모습"],
    ["prop", "白色兔 怀表", "열린 상태", "흰 토끼의 회중시계", "열린 상태"],
    ["prop", "黄色 雨伞", "열린 상태", "노란 우산", "열린 상태"],
    ["prop", "草莓 奶油 蛋糕", "완전 상태", "딸기 생크림 케이크", "완전 상태"],
    ["prop", "奶红茶", "컵", "밀크티", "컵"],
    ["prop", "黑色折叠伞", "收起状态", "검은 접이식 우산", "접힌 상태"],
    ["prop", "蓝色  雨伞", "展开状态", "파란 우산", "펼친 상태"],
    ["prop", "草莓奶油蛋糕", "完整状态", "딸기 생크림 케이크", "온전한 상태"],
    ["prop", "주인공의 银色怀表", "关闭状态", "주인공의 은색 회중시계", "닫힌 상태"],
    ["character", "阳철기사", "은색 갑옷 기사", "양철기사", "은색 갑옷 기사"],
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
    expect(item.id).toBe("1");
    expect(data.drama.name).toBe(name);
    expect(data.prompt).toBe(label);
    expect(dramaLabel(label, "ko-KR")).toBe(display + " · " + variant);
    expect(toAssetItems(nodes)[0].look).toBe(look);
  }
  const nodes = [{ id: "2", data: { kind: "script", label: "第 1 集 · 序" } }] as FlowNode[];
  expect(toAssetItems(nodes, {}, "ko-KR")[0].name).toBe("1화 · 서막");
});
test("장소 표현이 들어간 인물과 소품의 고유명은 그대로 표시한다", () => {
  for (const type of ["character", "prop"] as const) {
    const name = "首尔 书店";
    const data = { kind: "image", label: name, drama: { type, name, episodes: [1] } };
    const [item] = toAssetItems([{ id: "2", data }] as FlowNode[], {}, "ko-KR");
    expect(item.name).toBe(name);
    expect(dramaLabel(name, "ko-KR", type)).toBe(name);
  }
  expect(dramaLabel("前", "ko-KR")).toBe("前");
  expect(dramaLabel("内田咖啡馆", "ko-KR")).toBe("内田咖啡馆");
  expect(dramaLabel("공원 前田", "ko-KR")).toBe("공원 前田");
  expect(dramaLabel("Maple 公园 入口")).toBe("Maple 公园 入口");
});
test("소품으로 확인되지 않은 고유명, 색상만 있는 이름, 사용자 제목은 보존한다", () => {
  expect(dramaLabel("黄色 雨伞", "ko-KR", "character")).toBe("黄色 雨伞");
  expect(dramaLabel("红色", "ko-KR", "prop")).toBe("红色");
  expect(dramaLabel("黄色雨伞社", "ko-KR", "prop")).toBe("黄色雨伞社");
  expect(dramaLabel("奶红茶", "ko-KR")).toBe("奶红茶");
  expect(dramaLabel("雨伞", "ko-KR", "prop")).toBe("우산");
  expect(dramaLabel("雨伞 · 展开状态", "zh-CN", "prop")).toBe("雨伞 · 展开状态");
});
test("서버에서 붙인 그룹 및 제작 단계와 사용자 제목을 구분한다", () => {
  for (const [input, output] of [
    ["剧本资料（2）", "대본 자료 (2)"],
    ["第 01 集 · 片段制作", "1화 · 클립 제작"],
    ["第 01 集 · 片段制作（2）", "1화 · 클립 제작 (2)"],
    ["第 12 集 · 片段制作（13）", "12화 · 클립 제작 (13)"],
    ["第 12 集 · 소나기（3）", "12화 · 소나기（3）"],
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
