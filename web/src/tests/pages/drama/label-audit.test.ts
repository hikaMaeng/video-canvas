import { expect, test } from "bun:test";
import { auditLabels } from "../../../../scripts/check-drama-labels";

test("저장 자료와 캔버스 그룹의 표시 결과를 함께 검사하고 원문은 출력하지 않는다", () => {
  const result = auditLabels([
    { type: "prop", name: "黄色 雨伞", look: "열린 상태", label: "黄色 雨伞 · 열린 상태" },
    { type: "group", label: "第 01 集 · 片段制作（2）" },
    { type: "prop", name: "未登録", look: "기본", label: "未登録 · 기본" },
    { type: "scene", name: "장소", look: "未知状态", label: "장소" },
  ]);
  expect(result.checked).toBe(4);
  expect(result.unresolved).toBe(2);
  expect(result.byType).toEqual({ prop: 1, scene: 1 });
  expect(JSON.stringify(result)).not.toMatch(/\p{Script=Han}/u);
});
