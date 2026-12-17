import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { localize } from "../../../../locales/korean";
import { displayLabel } from "@/utils/korean";

function koreanBuild(path: string) {
  return localize(readFileSync(join(import.meta.dir, "../../..", path), "utf8"), path);
}

test("촬영 설정에서 회차와 예상 비용을 한국어 단위로 표시한다", () => {
  const view = koreanBuild("pages/drama/start-dialog/index.tsx");
  expect(view).toContain("초/회");
  expect(view).toContain("분석 및 기획에 약");
  expect(view).not.toMatch(/집합|약속|회차당|~까지 계획/);
  const units = koreanBuild("utils/drama/start-settings.ts");
  expect(units).toContain('episode: "화"');
  expect(units).not.toContain("세그먼트");
  for (const file of [
    "utils/drama/jobs.ts",
    "pages/drama/workspace/overview-area.tsx",
    "pages/drama/workspace/scripts-dialog.tsx",
    "pages/drama/drama-grid.tsx",
  ]) {
    expect(koreanBuild(file).includes("집합")).toBe(false);
  }
});

test("선택한 장르와 스타일, 기본 프롬프트만 번역하고 사용자 이름은 유지한다", () => {
  const view = koreanBuild("pages/drama/start-dialog/index.tsx");
  expect(view).toContain("displayLabel(styleName)");
  expect(view).toContain("displayLabel(genreName)");
  const rows = koreanBuild("components/drama/prompts/prompt-rows.tsx");
  expect(rows).toContain("displayLabel(presetLabel)");
  expect(rows).toContain("{displayLabel(item.name)}");
  expect(rows).toContain("{displayLabel(item.description)}");
  expect(rows).toContain('className="truncate">{item.name}');
  expect(displayLabel("真人都市电影", "ko-KR")).toBe("현대 도시 영화");
  expect(displayLabel("标准版", "ko-KR")).toBe("표준형");
  expect(displayLabel("사용자 이름", "ko-KR")).toBe("사용자 이름");
});

test("사전 분석 결과의 건수와 비율, 사용자가 쓴 제목을 보존한다", async () => {
  const { sourceSignals, sourceIssue } = await import("@/utils/drama/source-labels");
  const signals = "找到 0 个分集标记、12 个章节标题、3 个场次头；对白行占 67%";
  expect(sourceSignals(signals, "ko-KR")).toBe(
    "회차 표시 0개, 장 제목 12개, 장면 제목 3개, 대사 비율 67%",
  );
  expect(sourceSignals(signals)).toBe("依据：" + signals);
  const issue = { kind: "duplicate", count: 1, message: "连续重复标题：서울 画布" };
  expect(sourceIssue(issue, "ko-KR")).toBe("연속으로 반복된 제목 ‘서울 画布’");
  expect(
    sourceIssue({ kind: "episode_too_long", count: 1, message: "카페超过 4 万字" }, "ko-KR"),
  ).toBe("‘카페’의 분량이 4만 자를 넘습니다.");
  expect(
    sourceIssue({ kind: "split_long", count: 1, message: "超长章节已按段落拆分：카페" }, "ko-KR"),
  ).toBe("‘카페’의 분량이 길어 문단별로 나눴습니다.");
  expect(sourceIssue(issue)).toBe(issue.message);
  expect(sourceIssue({ ...issue, kind: "other" }, "ko-KR")).toBe(issue.message);
  expect(koreanBuild("utils/drama/source-labels.ts")).toContain('locale = "ko-KR"');
});

test("AI 판별 결과와 통계를 한국어로 표시하고 한국어 근거를 보존한다", async () => {
  const { sourceSignals } = await import("@/utils/drama/source-labels");
  const stats = "；规则统计：找到 0 个分集标记、0 个章节标题、0 个场次头；对白行占 0%";
  const counts = "회차 표시 0개, 장 제목 0개, 장면 제목 0개, 대사 비율 0%";
  const script = "AI 判断为剧本（有场次头、对白与动作提示，属短剧剧本）" + stats;
  expect(sourceSignals(script, "ko-KR")).toBe("AI 판별 결과는 대본입니다. " + counts);
  expect(sourceSignals("AI 判断为小说" + stats, "ko-KR")).toBe(
    "AI 판별 결과는 소설입니다. " + counts,
  );
  expect(sourceSignals("AI 判断为剧本（대사가 많습니다.）" + stats, "ko-KR")).toBe(
    "AI 판별 결과는 대본입니다. 대사가 많습니다. " + counts,
  );
  expect(sourceSignals(script)).toBe("依据：" + script);
});

test("저장된 프롬프트는 출처만 번역한다", async () => {
  const { savedPromptLabel } = await import("@/utils/drama/source-labels");
  expect(savedPromptLabel({ source: "mine", label: "我的 · 标准版" }, "ko-KR")).toBe(
    "내 프롬프트 · 标准版",
  );
  expect(savedPromptLabel({ source: "skill", label: "技能 · 엘리스" }, "ko-KR")).toBe(
    "스킬 · 엘리스",
  );
  expect(savedPromptLabel({ source: "builtin", label: "内置" }, "ko-KR")).toBe("기본 제공");
  expect(savedPromptLabel({ source: "mine", label: "内置" }, "ko-KR")).toBe("内置");
  expect(savedPromptLabel({ source: "mine", label: "我的 · 标准版" })).toBe("我的 · 标准版");
});

test("인물 카드와 등장 회차 선택기, 개요 포스터도 한국어 표시 규칙을 사용한다", () => {
  for (const file of ["character-node", "character-episode-usage"]) {
    const view = koreanBuild("components/canvas-editor/" + file + ".tsx");
    expect(view).not.toMatch(/집합|에피소드 수/);
    expect(view).toContain("등장 회차");
  }
  expect(koreanBuild("pages/drama/workspace/overview-area.tsx")).toContain("dramaLabel(asset.name");
});
