import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { localize } from "../../../../locales/korean";
import { displayLabel } from "@/utils/korean";

function built(name: string) {
  const path = "pages/drama/workspace/" + name;
  return localize(readFileSync(join(import.meta.dir, "../../..", path), "utf8"), path);
}

test("작업실의 서버 기본 제목과 장르는 표시할 때만 번역한다", async () => {
  const { workspaceTitle } = await import("@/pages/drama/workspace/workspace-text");
  expect(workspaceTitle("未命名短剧", "ko-KR")).toBe("제목 없는 숏드라마");
  expect(workspaceTitle("未命名短剧 2", "ko-KR")).toBe("未命名短剧 2");
  expect(workspaceTitle("真人都市电影", "ko-KR")).toBe("真人都市电影");
  expect(workspaceTitle("未命名短剧")).toBe("未命名短剧");
  expect(displayLabel("真人都市电影", "ko-KR")).toBe("현대 도시 영화");
  expect(built("workspace-text.ts")).toContain('locale = "ko-KR"');
  expect(built("topbar.tsx")).toContain("workspaceTitle(drama.title)");
  expect(built("topbar.tsx")).toContain("if (next === title) return");
  expect(built("topbar.tsx")).toContain("displayLabel(");
  expect(built("project-settings-dialog.tsx")).toContain("displayLabel(");
  expect(built("project-settings-dialog.tsx")).toContain("drama.styleCustom");
});

test("작업 실패, 자동 기획 중단, 이미지 등록, 내보내기 오류와 외부 진단을 구분한다", async () => {
  const { workspaceMessage, failureCount } = await import("@/pages/drama/workspace/workspace-text");
  expect(failureCount(1, "ko-KR")).toBe("실패 1건");
  expect(failureCount(3)).toBe("3 个失败");
  expect(workspaceMessage("服务内部错误", "ko-KR")).toBe("서버에서 오류가 발생했습니다.");
  expect(workspaceMessage("生成超时，积分已退回", "ko-KR")).toContain("환불");
  expect(workspaceMessage("文本模型响应超时，请稍后重试", "ko-KR")).toContain("시간");
  expect(workspaceMessage("方舟请求达到限流，请稍后再试", "ko-KR")).toContain("한도");
  expect(workspaceMessage("转码失败：无法合成视频", "ko-KR")).toContain("합성");
  expect(workspaceMessage("服务内部错误 [trace=12]", "ko-KR")).toBe("服务内部错误 [trace=12]");
  expect(workspaceMessage("服务内部错误")).toBe("服务内部错误");
  const bar = built("job-bar.tsx");
  expect(bar).toContain("workspaceMessage(jobFailureMessage(job))");
  expect(bar).toContain("workspaceMessage(drama.pauseReason)");
  expect(bar).toContain("failureCount(summary.failed)");
  for (const f of ["asset-card.tsx", "role-filing-progress.tsx", "final/final-area.tsx"])
    expect(built(f)).toContain("workspaceMessage(");
});

test("첫 회차와 원문의 기본 서막 제목만 번역하고 실제 대본과 다른 회차 제목을 보존한다", async () => {
  const { episodeHeading, episodeTitle } = await import("@/pages/drama/workspace/workspace-text");
  expect(episodeHeading(1, "序", "ko-KR")).toBe("1화 · 서막");
  expect(episodeHeading(2, "序", "ko-KR")).toBe("2화 · 序");
  expect(episodeTitle(1, "序章", "ko-KR")).toBe("序章");
  expect(episodeTitle(1, "第 1 段", "ko-KR")).toBe("1단락");
  expect(episodeHeading(1, "序")).toBe("第 1 集 · 序");
  expect(built("script-area.tsx")).toContain("이 회차의 장면");
  expect(built("script-area.tsx")).toContain("episodeHeading(no, summary.title)");
  expect(built("episode-rail.tsx")).toContain("episodeHeading(episode.no, episode.title)");
  expect(built("script-editor/source-pane.tsx")).toContain("episodeTitle(unit.no, unit.title)");
});

test("대본 편집기에서 CSS로 붙이는 장면 이름에도 한국어를 사용한다", () => {
  const row = built("script-editor/element-row.tsx");
  expect(row.includes("content-['空镜")).toBe(false);
  expect(row).toContain("풍경");
  expect(row).toContain("value={el.text}");
  expect(built("script-editor/scene-heading.tsx")).toContain("value={scene.timeLabel}");
});
