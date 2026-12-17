import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { localize } from "../../../../locales/korean";
import { displayLabel } from "@/utils/korean";

const root = join(import.meta.dir, "../../..");

function built(file: string) {
  return localize(readFileSync(join(root, file), "utf8"), file);
}

test("숏드라마 빌드 후 화면 문구와 CSS에 남은 한자를 파일과 행 번호로 보고한다", () => {
  const missed: string[] = [];
  for (const dir of ["pages/drama", "components/drama", "components/timeline-editor"]) {
    for (const path of new Bun.Glob(dir + "/**/*.{ts,tsx}").scanSync({ cwd: root })) {
      const file = path.replaceAll("\\", "/");
      /** Server keys and the inactive source locale have their own behavior tests. */
      if (file === "pages/drama/workspace/workspace-text.ts") continue;
      const source = ts.createSourceFile(file, built(file), ts.ScriptTarget.Latest, true);
      function visit(node: ts.Node) {
        if (
          (ts.isJsxText(node) || ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) &&
          /\p{Script=Han}/u.test(node.text)
        ) {
          /** Time values are persisted in the original language and shown through displayLabel. */
          if (
            file.endsWith("/scene-heading.tsx") &&
            ts.isArrayLiteralExpression(node.parent) &&
            ts.isVariableDeclaration(node.parent.parent) &&
            node.parent.parent.name.getText() === "TIMES" &&
            !/\p{Script=Han}/u.test(displayLabel(node.text, "ko-KR"))
          )
            return;
          const { line } = source.getLineAndCharacterOfPosition(node.getStart());
          missed.push(file + ":" + (line + 1) + " " + node.text.trim());
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  expect(missed).toEqual([]);
  expect(built("pages/drama/workspace/script-editor/scene-heading.tsx")).toContain(
    "label: displayLabel(t)",
  );
});

test("타임라인 헤더와 내보내기 오류 모두 표시용 이름을 사용한다", () => {
  const header = built("components/timeline-editor/timeline/track-header.tsx");
  expect(header.includes("track.name")).toBe(false);
  expect(header).toContain("trackDisplayName(track)");
  expect(header).toContain("title={name}");
  expect(built("utils/drama/timeline.ts")).toContain("trackDisplayName(track)");
  expect(built("components/timeline-editor/track-name.ts")).toContain('locale = "ko-KR"');
});

test("공유 작품과 목록에도 기본 제목과 회차명을 적용하고 캔버스 제목과 본문은 보존한다", () => {
  const grid = built("pages/drama/drama-grid.tsx");
  expect(grid).toContain("workspaceTitle(drama.title)");
  expect(grid).toContain("seed={drama.title}");
  expect(built("pages/drama/shared-list.tsx")).toContain(
    "canvas ? item.title : workspaceTitle(item.title)",
  );
  const reader = built("pages/drama/shared-reader.tsx");
  expect(reader).toContain("workspaceTitle(view.title)");
  expect(reader).toContain("episodeHeading(item.no, item.title)");
  expect(reader).toContain("episodeTitle(episode.no, episode.title)");
  expect(reader).toContain("episode.script ||");
  expect(reader).toContain("{seg.prompt}");
});

test("영상 생성 오류와 대본 편집기 도구를 한국어로 표시하고 모델 입력은 보존한다", () => {
  const plan = built("utils/drama/segment-input.ts");
  expect(plan.includes("这份 H3 转写稿")).toBe(false);
  expect(plan).toContain("참조 이미지가 필요합니다");
  expect(plan).toContain("built.input.prompt = composed.prompt");
  expect(built("utils/drama/board.ts")).toContain('startsWith("【时间轴】")');
  expect(built("utils/drama/script-doc.ts")).toContain('shot: "풍경"');
  expect(built("pages/drama/workspace/script-editor/element-bar.tsx")).toContain("새 장면");
});
